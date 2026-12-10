<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use DateTimeImmutable;
use DateTimeZone;
use EventSphere\Market;
use PDO;

final class EventRepository
{
    public const FIELDS = 'e.id, e.slug, e.title, e.description, e.category, e.type, e.event_date,
        e.venue, e.district, e.location, e.price, e.capacity, e.is_featured, e.revision,
        o.business_name AS organizer_name, o.slug AS organizer_slug,
        CASE WHEN EXISTS (SELECT 1 FROM event_covers cover WHERE cover.event_id = e.id) THEN e.revision END AS cover_revision';

    public const PUBLIC_VISIBILITY = "e.status = 'approved' AND o.verification_status = 'approved'";
    private const CATALOG_JOIN = ' FROM events e JOIN organizer_profiles o ON o.id = e.organizer_id';
    public const PUBLIC_CATALOG = self::CATALOG_JOIN . ' WHERE ' . self::PUBLIC_VISIBILITY;
    private const GROUP_TOTAL = "CASE WHEN e.type = 'ticketed' THEN e.price * CAST(%s AS UNSIGNED) ELSE e.price END";
    public const SORTS = [
        'date_asc' => 'e.event_date, e.id',
        'price_asc' => 'e.price, e.event_date, e.id',
        'rating_desc' => 'stats.average DESC, stats.review_count DESC, e.event_date, e.id',
    ];

    public function __construct(private readonly PDO $connection)
    {
    }

    public function paginate(array $filters, int $page, int $perPage): array
    {
        $sort = $filters['sort'] ?? 'date_asc';
        $aboveBudget = $filters['above_budget'] ?? false;
        $hasRatings = isset($filters['min_rating']) || $sort === 'rating_desc';
        $ratingsJoin = $hasRatings ? ' LEFT JOIN (' . ReviewRepository::ORGANIZER_RATINGS . ') stats ON stats.organizer_id = o.id' : '';
        $where = ' WHERE ' . self::PUBLIC_VISIBILITY;
        $params = [];

        if (isset($filters['q'])) {
            $terms = preg_split('/\s+/u', $filters['q'], -1, PREG_SPLIT_NO_EMPTY);
            foreach ($terms as $index => $term) {
                $key = 'term' . $index;
                $where .= " AND CONCAT_WS(' ', e.title, e.description, e.venue, e.district, e.location, o.business_name)
                    LIKE :$key ESCAPE '!'";
                $params[$key] = self::contains($term);
            }
        }

        if (isset($filters['category'])) {
            $where .= ' AND e.category = :category';
            $params['category'] = $filters['category'];
        }
        if (isset($filters['event_type'])) {
            $where .= ' AND e.type = :event_type';
            $params['event_type'] = $filters['event_type'];
        }

        if (isset($filters['location'])) {
            $where .= " AND (e.district LIKE :district ESCAPE '!' OR e.location LIKE :location ESCAPE '!')";
            $params['district'] = self::contains($filters['location']);
            $params['location'] = $params['district'];
        }

        if (isset($filters['max_price'])) {
            $where .= ' AND e.price <= :max_price';
            $params['max_price'] = $filters['max_price'];
        }
        if (isset($filters['group_budget'])) {
            $comparison = $aboveBudget ? ' > ' : ' <= ';
            $where .= ' AND (' . sprintf(self::GROUP_TOTAL, ':budget_quantity') . ')' . $comparison . 'CAST(:group_budget AS DECIMAL(12, 2))';
            $params['budget_quantity'] = $filters['group_size'];
            $params['group_budget'] = $filters['group_budget'];
        }

        if (isset($filters['featured'])) {
            $where .= ' AND e.is_featured = 1';
        }
        if (isset($filters['organizer_id'])) {
            $where .= ' AND e.organizer_id = :organizer';
            $params['organizer'] = $filters['organizer_id'];
        }
        if (isset($filters['min_rating'])) {
            $where .= ' AND stats.average >= :min_rating';
            $params['min_rating'] = $filters['min_rating'];
        }

        $where .= $this->availabilityFilters($filters, $params);

        $count = $this->connection->prepare('SELECT COUNT(*)' . self::CATALOG_JOIN
            . (isset($filters['min_rating']) ? $ratingsJoin : '') . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $offset = ($page - 1) * $perPage;
        $data = [];

        if ($offset < $total) {
            $order = self::SORTS[$sort];
            if ($aboveBudget) {
                $order = sprintf(self::GROUP_TOTAL, ':ordered_quantity') . ', ' . $order;
                $params['ordered_quantity'] = $filters['group_size'];
            }
            $results = $this->connection->prepare(
                'SELECT ' . self::FIELDS
                . ($hasRatings ? ', stats.average AS organizer_rating, COALESCE(stats.review_count, 0) AS organizer_review_count' : '')
                . self::CATALOG_JOIN . $ratingsJoin . $where . ' ORDER BY ' . $order . ' LIMIT :limit OFFSET :offset',
            );
            foreach ($params as $key => $value) {
                $results->bindValue($key, $value);
            }
            $results->bindValue('limit', $perPage, PDO::PARAM_INT);
            $results->bindValue('offset', $offset, PDO::PARAM_INT);
            $results->execute();
            $data = array_map(self::eventData(...), $results->fetchAll());
        }

        return ['data' => $data, 'meta' => [
            'page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'total_pages' => (int) ceil($total / $perPage),
        ]];
    }

    private function availabilityFilters(array $filters, array &$params): string
    {
        if (!isset($filters['date_from_utc']) && !isset($filters['date_to_utc']) && !isset($filters['group_size'])) {
            return '';
        }
        $tickets = "e.type = 'ticketed'";
        $services = "e.type = 'service'";
        if (isset($filters['date_from_utc'])) {
            $tickets .= ' AND e.event_date >= :date_from';
            $params['date_from'] = $filters['date_from_utc'];
        }
        if (isset($filters['date_to_utc'])) {
            $tickets .= ' AND e.event_date < :date_to';
            $params['date_to'] = $filters['date_to_utc'];
            // Bookings already enforce the listing's first service day.
            $services .= ' AND (SELECT COUNT(DISTINCT b.service_date) FROM bookings b
                   WHERE b.event_id = e.id AND b.service_date BETWEEN :reserved_from AND :reserved_to
                     AND b.status IN ' . BookingRepository::OCCUPIED . ')
                 < DATEDIFF(:service_end, GREATEST(:service_start, DATE(DATE_ADD(e.event_date, INTERVAL 6 HOUR)))) + 1';
            $params['reserved_from'] = $params['service_start'] = $filters['service_start'];
            $params['reserved_to'] = $params['service_end'] = $filters['service_end'];
        }
        $capacity = '';
        if (isset($filters['group_size'])) {
            $capacity = ' AND e.capacity >= :group_size';
            $tickets .= ' AND e.event_date > UTC_TIMESTAMP() AND e.capacity >= :remaining + (
                SELECT COALESCE(SUM(b.quantity), 0) FROM bookings b WHERE b.event_id = e.id AND b.status IN '
                . BookingRepository::OCCUPIED . ')';
            $params['group_size'] = $params['remaining'] = $filters['group_size'];
        }

        return $capacity . " AND (($tickets) OR ($services))";
    }

    public function firstServiceDates(array $events, string $from, string $through): array
    {
        $services = array_filter($events, static fn (array $event): bool => $event['type'] === 'service');
        if ($services === []) {
            return [];
        }

        $ids = array_column($services, 'id');
        $placeholders = implode(', ', array_fill(0, count($ids), '?'));
        $reservations = $this->connection->prepare(
            "SELECT event_id, service_date FROM bookings WHERE event_id IN ($placeholders)
                AND service_date BETWEEN ? AND ? AND status IN " . BookingRepository::OCCUPIED,
        );
        $reservations->execute([...$ids, $from, $through]);
        $reserved = [];
        foreach ($reservations->fetchAll() as $row) {
            $reserved[$row['event_id']][$row['service_date']] = true;
        }

        $dates = [];
        foreach ($services as $event) {
            $id = $event['id'];
            $first = max($from, substr($event['event_date'], 0, 10));
            $day = new DateTimeImmutable($first, new DateTimeZone(Market::TIME_ZONE));
            while ($first <= $through && isset($reserved[$id][$first])) {
                $day = $day->modify('+1 day');
                $first = $day->format('Y-m-d');
            }
            if ($first <= $through) {
                $dates[$id] = $first;
            }
        }

        return $dates;
    }

    public function find(string $id): ?array
    {
        $field = ctype_digit($id) ? 'e.id' : 'e.slug';
        $result = $this->connection->prepare('SELECT ' . self::FIELDS . self::PUBLIC_CATALOG . " AND $field = :id");
        $result->execute(['id' => $id]);
        $row = $result->fetch();

        return $row === false ? null : self::eventData($row);
    }

    public function organizerOverview(string $userId): array
    {
        $owned = ' FROM events e JOIN organizer_profiles o ON e.organizer_id = o.id WHERE o.user_id = ?';
        $visible = "e.status = 'approved' AND o.verification_status = 'approved'";
        $count = $this->connection->prepare(
            "SELECT COUNT(*) AS total, COALESCE(SUM($visible), 0) AS published,
                COALESCE(SUM(e.status = 'pending'), 0) AS pending" . $owned,
        );
        $count->execute([$userId]);
        $counts = array_map('intval', $count->fetch());

        $recent = $this->connection->prepare(
            "SELECT e.id, e.slug, e.title, e.event_date, e.status, ($visible) AS is_public" . $owned
                . ' ORDER BY e.created_at DESC, e.id DESC LIMIT 5',
        );
        $recent->execute([$userId]);
        $events = $recent->fetchAll();
        foreach ($events as &$event) {
            $event['id'] = (string) $event['id'];
            $event['is_public'] = (bool) $event['is_public'];
            $event['event_date'] = self::marketDate($event['event_date']);
        }
        unset($event);

        return ['counts' => $counts, 'recent_events' => $events];
    }

    public static function contains(string $value): string
    {
        return '%' . strtr($value, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
    }

    public static function eventData(array $row): array
    {
        $row['id'] = (string) $row['id'];
        $row['capacity'] = (int) $row['capacity'];
        $row['revision'] = (int) $row['revision'];
        $row['cover_revision'] = $row['cover_revision'] === null ? null : (int) $row['cover_revision'];
        $row['is_featured'] = (bool) $row['is_featured'];
        if (array_key_exists('organizer_rating', $row)) {
            $row['organizer_rating'] = $row['organizer_rating'] === null ? null : (float) $row['organizer_rating'];
            $row['organizer_review_count'] = (int) $row['organizer_review_count'];
        }
        $row['event_date'] = self::marketDate($row['event_date']);
        $row['country_code'] = Market::COUNTRY_CODE;
        $row['currency'] = Market::CURRENCY;
        $row['time_zone'] = Market::TIME_ZONE;

        return $row;
    }

    private static function marketDate(string $utcDate): string
    {
        return (new DateTimeImmutable($utcDate, new DateTimeZone('UTC')))
            ->setTimezone(new DateTimeZone(Market::TIME_ZONE))
            ->format(DATE_ATOM);
    }
}
