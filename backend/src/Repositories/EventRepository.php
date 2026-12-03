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
        e.venue, e.district, e.location, e.price, e.capacity, e.is_featured, e.revision, o.business_name AS organizer_name,
        CASE WHEN EXISTS (SELECT 1 FROM event_covers cover WHERE cover.event_id = e.id) THEN e.revision END AS cover_revision';

    public const PUBLIC_VISIBILITY = "e.status = 'approved' AND o.verification_status = 'approved'";
    public const PUBLIC_CATALOG = ' FROM events e JOIN organizer_profiles o ON o.id = e.organizer_id WHERE '
        . self::PUBLIC_VISIBILITY;

    public function __construct(private readonly PDO $connection)
    {
    }

    public function paginate(array $filters, int $page, int $perPage): array
    {
        $where = self::PUBLIC_CATALOG;
        $params = [];

        if (isset($filters['q'])) {
            $terms = preg_split('/\s+/u', $filters['q'], -1, PREG_SPLIT_NO_EMPTY);
            foreach ($terms as $index => $term) {
                $key = 'term' . $index;
                $where .= " AND CONCAT_WS(' ', e.title, e.description, e.venue, e.district, e.location, o.business_name)
                    LIKE :$key ESCAPE '!'";
                $params[$key] = $this->contains($term);
            }
        }

        if (isset($filters['category'])) {
            $where .= ' AND e.category = :category';
            $params['category'] = $filters['category'];
        }

        if (isset($filters['location'])) {
            $where .= " AND (e.district LIKE :district ESCAPE '!' OR e.location LIKE :location ESCAPE '!')";
            $params['district'] = $this->contains($filters['location']);
            $params['location'] = $params['district'];
        }

        if (isset($filters['max_price'])) {
            $where .= ' AND e.price <= :max_price';
            $params['max_price'] = $filters['max_price'];
        }

        if (isset($filters['featured'])) {
            $where .= ' AND e.is_featured = 1';
        }

        $count = $this->connection->prepare('SELECT COUNT(*)' . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $offset = ($page - 1) * $perPage;
        $data = [];

        if ($offset < $total) {
            $results = $this->connection->prepare(
                'SELECT ' . self::FIELDS . $where . ' ORDER BY e.event_date, e.id LIMIT :limit OFFSET :offset',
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

    private function contains(string $value): string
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
