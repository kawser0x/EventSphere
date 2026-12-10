<?php

declare(strict_types=1);

namespace EventSphere\Ai;

final class OrganizerStarterDraft
{
    private const CATEGORIES = [
        'wedding' => '/\b(?:weddings?|weadd?ings?|wedings?|biye|nikah)\b|বিয়ে|বিয়ে|বিবাহ/u',
        'birthday' => '/\bbirthdays?\b|জন্মদিন/u',
        'concert' => '/\b(?:concerts?|live music|gigs?)\b|কনসার্ট/u',
    ];

    private const PLACEHOLDERS = [
        'venue' => ['Venue|স্থান|ভেন্যু', '[venue]', '[ভেন্যু]'],
        'date' => ['Date|তারিখ', '[date and time]', '[তারিখ ও সময়]'],
        'guests' => ['Guests|Group size|অতিথি', '[guest count]', '[অতিথির সংখ্যা]'],
        'includes' => ['Includes|Package includes|প্যাকেজে থাকবে', '[confirmed package details]', '[প্যাকেজে যা থাকছে]'],
        'artists' => ['Artists?|Performers?|শিল্পী', '[confirmed performers]', '[নিশ্চিত শিল্পীদের নাম]'],
    ];

    public static function respond(array $messages): array
    {
        $requests = array_reverse(array_column(array_filter($messages, static fn (array $turn): bool => $turn['role'] === 'user'), 'content'));
        $latest = mb_strtolower($requests[0], 'UTF-8');
        $bangla = !preg_match('/\bin english\b|ইংরেজিতে/u', $latest)
            && (bool) preg_match('/[\x{0980}-\x{09FF}]|\b(?:biye|kivabe|kibhabe|koro|dao|jon|bangla)\b/u', mb_strtolower(implode("\n", $requests), 'UTF-8'));
        $category = null;
        $context = [];
        foreach ($requests as $request) {
            $mentioned = self::category($request);
            if ($category !== null && $mentioned !== null && $mentioned !== $category) {
                break;
            }
            $category ??= $mentioned;
            $context[] = $request;
        }

        if ($category === null) {
            return [
                'reply' => $bangla ? 'কোন ইভেন্টের জন্য সাহায্য চান—বিয়ে, জন্মদিন, নাকি কনসার্ট?' : 'Which event can I help with: a wedding, a birthday, or a concert?',
                'description' => '', 'steps' => [],
            ];
        }

        [$draft, $steps] = ($bangla ? self::BANGLA : self::ENGLISH)[$category];
        $descriptionRequested = preg_match('/\b(?:description|draft|copy|write|shorter)\b|বর্ণনা|খসড়া|ছোট করে|লিখে/u', $latest);
        $planningRequested = preg_match('/\b(?:plan|organize|checklist|how to|kivabe|kibhabe)\b|পরিকল্পনা|কীভাবে|কিভাবে|করণীয়/u', $latest);
        if ($planningRequested && !$descriptionRequested) {
            return ['reply' => $bangla ? 'এই কাজগুলো দিয়ে পরিকল্পনা শুরু করুন।' : 'Start your plan with these tasks.', 'description' => '', 'steps' => $steps];
        }

        $details = [];
        foreach (self::PLACEHOLDERS as $field => [$labels, $english, $bengali]) {
            $details['{' . $field . '}'] = $bangla ? $bengali : $english;
            foreach ($context as $request) {
                if (preg_match('/(?:^|[\n;])\h*(?:' . $labels . ')\h*[:：]\h*([^\r\n;]{1,120})/iu', $request, $match) && trim($match[1]) !== '') {
                    $details['{' . $field . '}'] = trim($match[1]);
                    break;
                }
            }
        }

        if (preg_match('/\bshorter\b|ছোট করে|সংক্ষিপ্ত/u', $latest)) {
            $draft = explode("\n\n", $draft, 2)[0];
        }
        if (preg_match('/\b(?:description|copy) only\b|শুধু.{0,12}বর্ণনা/u', $latest)) {
            $steps = [];
        }

        return [
            'reply' => $bangla
                ? 'এই খসড়া দিয়ে শুরু করুন। ব্র্যাকেটের তথ্যগুলো নিশ্চিত করে নিজের তথ্য বসান। নতুন তথ্য দিতে “ভেন্যু: …” বা “তারিখ: …” লিখুন।'
                : 'Here’s a starter draft. Replace the bracketed fields with your confirmed details. You can add details in chat using “Venue: …” or “Date: …” on separate lines.',
            'description' => strtr($draft, $details), 'steps' => $steps,
        ];
    }

    private static function category(string $request): ?string
    {
        $request = mb_strtolower($request, 'UTF-8');
        foreach (self::CATEGORIES as $category => $pattern) {
            if (preg_match($pattern, $request)) {
                return $category;
            }
        }

        return null;
    }

    private const ENGLISH = [
        'wedding' => [
            "Bring your family and friends together for your wedding reception at {venue} on {date}. This package is planned for {guests} guests.\n\nYour package includes {includes}. Share your reception schedule and seating preferences when you inquire so we can review the arrangements with you.",
            ['Confirm the guest list, venue layout, arrival times, and ceremony or reception schedule.', 'List catering, décor, photography, and coordination separately with their costs and inclusions.', 'Decide who will handle vendor arrivals and family requests on the day.'],
        ],
        'birthday' => [
            "Celebrate a birthday with friends and family at {venue} on {date}. This party package is designed for {guests} guests.\n\nYour package includes {includes}. Tell us the age group and your preferred theme so we can discuss the setup for your celebration.",
            ['Confirm the guest count, age group, and budget before choosing the activities.', 'Set the times for arrivals, games, refreshments, and cake cutting.', 'Confirm who provides the cake, decorations, and cleanup. Ask about any dietary requirements.'],
        ],
        'concert' => [
            "Join us at {venue} on {date} for a live concert featuring {artists}. Bring your friends and enjoy an evening of live music.\n\nCheck the listing for the final lineup, ticket options, door times, and entry details before you book.",
            ['Confirm the lineup and set lengths, then schedule load-in, soundcheck, doors, and sets.', 'Agree on venue capacity and ticket tiers. Brief the entrance, queue, accessibility, and crowd teams.', 'Confirm the sound and stage requirements with artists and plan for weather if the show is outdoors.'],
        ],
    ];

    private const BANGLA = [
        'wedding' => [
            "{date}-এ {venue}-এ পরিবার ও বন্ধুদের সঙ্গে বিয়ের সংবর্ধনা উদ্‌যাপন করুন। প্যাকেজটি {guests} জন অতিথির জন্য সাজানো।\n\nপ্যাকেজে থাকছে {includes}। আসনবিন্যাস ও অনুষ্ঠানের সময়সূচি নিয়ে আলোচনা করতে আপনার পরিকল্পনা আমাদের জানান।",
            ['অতিথির তালিকা, ভেন্যুর আসনবিন্যাস ও অনুষ্ঠানের সময়সূচি চূড়ান্ত করুন।', 'খাবার, সাজসজ্জা ও ফটোগ্রাফির খরচ এবং প্যাকেজে কোন সেবা থাকবে তা লিখুন।', 'অনুষ্ঠানের দিন সরবরাহকারী ও পরিবারের সঙ্গে যোগাযোগের জন্য একজনকে দায়িত্ব দিন।'],
        ],
        'birthday' => [
            "{date}-এ {venue}-এ পরিবার ও বন্ধুদের সঙ্গে জন্মদিন উদ্‌যাপন করুন। প্যাকেজটি {guests} জন অতিথির জন্য।\n\nপ্যাকেজে থাকছে {includes}। উদ্‌যাপনের থিম ও অতিথিদের বয়সের গ্রুপ জানালে আয়োজন নিয়ে আলোচনা করতে পারব।",
            ['অতিথির সংখ্যা, বয়সের গ্রুপ ও বাজেট ধরে খেলাধুলা বা বিনোদন ঠিক করুন।', 'অতিথি আসা, খেলা, খাবার ও কেক কাটার সময় ঠিক করুন।', 'কেক, সাজসজ্জা ও পরিষ্কারের দায়িত্ব ঠিক করুন। খাবারে বিশেষ চাহিদা আছে কি না জেনে নিন।'],
        ],
        'concert' => [
            "{date}-এ {venue}-এ লাইভ কনসার্টে যোগ দিন। মঞ্চে থাকবেন {artists}। বন্ধুদের সঙ্গে সরাসরি গান শোনার এক সন্ধ্যা কাটান।\n\nটিকিট কাটার আগে চূড়ান্ত শিল্পী তালিকা, প্রবেশের সময় ও টিকিটের ধরন দেখে নিন।",
            ['শিল্পীদের তালিকা নিশ্চিত করে সাউন্ডচেক, প্রবেশ ও পরিবেশনার সময় ঠিক করুন।', 'ভেন্যুর ধারণক্ষমতা ও টিকিটের ধরন ঠিক করুন। প্রবেশপথ, সারি ও চলাচলের ব্যবস্থার দায়িত্ব ভাগ করুন।', 'শিল্পীদের সঙ্গে সাউন্ড ও মঞ্চের চাহিদা ঠিক করুন। খোলা ভেন্যুতে আবহাওয়ার বিকল্প পরিকল্পনা রাখুন।'],
        ],
    ];
}
