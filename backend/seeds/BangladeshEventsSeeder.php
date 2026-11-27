<?php

declare(strict_types=1);

use EventSphere\Market;
use Phinx\Seed\AbstractSeed;

final class BangladeshEventsSeeder extends AbstractSeed
{
    public function run(): void
    {
        $connection = $this->getAdapter()->getConnection();
        $insertOrganizer = $connection->prepare(<<<'SQL'
            INSERT INTO organizer_profiles (slug, business_name, verification_status) VALUES (?, ?, 'approved')
            ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
            SQL);
        $insertEvent = $connection->prepare(<<<'SQL'
            INSERT INTO events (
                organizer_id, slug, title, description, category, type, event_date,
                venue, district, location, price, capacity, status, is_featured
            ) VALUES (
                :organizer_id, :slug, :title, :description, :category, :type, :event_date,
                :venue, :district, :location, :price, :capacity, 'approved', :is_featured
            ) ON DUPLICATE KEY UPDATE id = id
            SQL);

        $localZone = new DateTimeZone(Market::TIME_ZONE);
        $utc = new DateTimeZone('UTC');

        foreach ($this->events() as $event) {
            $organizer = $event['organizer'];
            $slug = 'demo-' . trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($organizer)), '-');
            $insertOrganizer->execute([$slug, $organizer]);

            unset($event['organizer']);
            $event['organizer_id'] = $connection->lastInsertId();
            $event['event_date'] = (new DateTimeImmutable($event['event_date'], $localZone))
                ->setTimezone($utc)
                ->format('Y-m-d H:i:s');
            $insertEvent->execute($event);
        }
    }

    private function events(): array
    {
        return [
            [
                'organizer' => 'Open Stage Collective',
                'slug' => 'dhaka-open-air',
                'title' => 'Dhaka Open Air',
                'description' => 'Live sets from local indie and alternative musicians on an outdoor stage.',
                'category' => 'concert', 'type' => 'ticketed', 'event_date' => '2026-12-12 18:00:00',
                'venue' => 'Lakeside Grounds', 'district' => 'Dhaka', 'location' => 'Hatirjheel, Dhaka',
                'price' => '1200.00', 'capacity' => 800, 'is_featured' => 1,
            ],
            [
                'organizer' => 'Courtyard Celebrations',
                'slug' => 'the-garden-wedding',
                'title' => 'The Garden Wedding',
                'description' => 'An outdoor wedding package with a floral arch, seating, lighting and coordination.',
                'category' => 'wedding', 'type' => 'service', 'event_date' => '2026-12-18 16:30:00',
                'venue' => 'The Palm Courtyard', 'district' => 'Dhaka', 'location' => 'Uttara, Dhaka',
                'price' => '85000.00', 'capacity' => 150, 'is_featured' => 1,
            ],
            [
                'organizer' => 'Chattogram Design Exchange',
                'slug' => 'chattogram-design-forum',
                'title' => 'Chattogram Design Forum',
                'description' => 'A day of design talks, panel discussions and networking.',
                'category' => 'corporate', 'type' => 'ticketed', 'event_date' => '2026-12-20 10:00:00',
                'venue' => 'The Assembly Hall', 'district' => 'Chattogram', 'location' => 'Agrabad, Chattogram',
                'price' => '2500.00', 'capacity' => 240, 'is_featured' => 1,
            ],
            [
                'organizer' => 'Little Lanterns Events',
                'slug' => 'rajshahi-lanterns-birthday',
                'title' => 'Little Lanterns Birthday',
                'description' => 'A garden birthday package with a cake table, balloon setup and hosted games.',
                'category' => 'birthday', 'type' => 'service', 'event_date' => '2026-12-22 15:30:00',
                'venue' => 'The Lantern Garden', 'district' => 'Rajshahi', 'location' => 'Boalia, Rajshahi',
                'price' => '22000.00', 'capacity' => 40, 'is_featured' => 0,
            ],
            [
                'organizer' => 'Sylhet on Foot',
                'slug' => 'sylhet-tea-garden-walk',
                'title' => 'Sylhet Tea Garden Walk',
                'description' => 'A guided walk through the landscape and heritage of Sylhet’s tea estates.',
                'category' => 'cultural', 'type' => 'ticketed', 'event_date' => '2026-12-26 09:00:00',
                'venue' => 'Tea Garden Meeting Point', 'district' => 'Sylhet', 'location' => 'Sadar, Sylhet',
                'price' => '650.00', 'capacity' => 24, 'is_featured' => 0,
            ],
            [
                'organizer' => 'Earth & Ember Studio',
                'slug' => 'coffee-and-clay-weekend',
                'title' => 'Coffee & Clay Weekend',
                'description' => 'A beginner-friendly ceramics workshop with clay, tools and a coffee included.',
                'category' => 'others', 'type' => 'ticketed', 'event_date' => '2027-01-02 11:00:00',
                'venue' => 'Earth & Ember Studio', 'district' => 'Dhaka', 'location' => 'Banani, Dhaka',
                'price' => '1800.00', 'capacity' => 16, 'is_featured' => 0,
            ],
            [
                'organizer' => 'Dhaka Design Exchange',
                'slug' => 'dhaka-design-forum',
                'title' => 'Dhaka Design Forum',
                'description' => 'Talks about product, architecture and visual design with an afternoon networking session.',
                'category' => 'corporate', 'type' => 'ticketed', 'event_date' => '2026-12-20 10:00:00',
                'venue' => 'The Assembly Hall', 'district' => 'Dhaka', 'location' => 'Gulshan, Dhaka',
                'price' => '2500.00', 'capacity' => 240, 'is_featured' => 0,
            ],
            [
                'organizer' => 'Little Lanterns Events',
                'slug' => 'little-lanterns-birthday',
                'title' => 'Little Lanterns Birthday',
                'description' => 'A birthday package with a decorated cake table, balloons and hosted garden games.',
                'category' => 'birthday', 'type' => 'service', 'event_date' => '2026-12-22 15:30:00',
                'venue' => 'The Lantern Garden', 'district' => 'Dhaka', 'location' => 'Dhanmondi, Dhaka',
                'price' => '22000.00', 'capacity' => 40, 'is_featured' => 0,
            ],
            [
                'organizer' => 'Dhaka on Foot',
                'slug' => 'old-dhaka-heritage-walk',
                'title' => 'Old Dhaka Heritage Walk',
                'description' => 'A guided walk through Old Dhaka’s historic lanes and riverfront.',
                'category' => 'cultural', 'type' => 'ticketed', 'event_date' => '2026-12-26 09:00:00',
                'venue' => 'Riverside Meeting Point', 'district' => 'Dhaka', 'location' => 'Old Dhaka, Dhaka',
                'price' => '650.00', 'capacity' => 24, 'is_featured' => 0,
            ],
        ];
    }
}
