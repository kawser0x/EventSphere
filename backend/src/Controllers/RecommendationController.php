<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use DateTimeImmutable;
use DateTimeZone;
use EventSphere\Ai\EventRecommendations;
use EventSphere\Ai\GeminiClient;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\Repositories\EventRepository;
use EventSphere\Repositories\RateLimitRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class RecommendationController
{
    public function __construct(private readonly array $database, private readonly GeminiClient $gemini)
    {
    }

    public function find(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $fields = [];
        $eventType = $body['event_type'] ?? null;
        if ($eventType !== null && !in_array($eventType, ['service', 'ticketed'], true)) {
            $fields['event_type'] = 'Choose a service package or a ticketed event.';
        }
        $budget = $body['budget'] ?? null;
        if (($budget !== null || $eventType !== 'service')
            && ((!is_string($budget) && !is_int($budget) && !is_float($budget))
                || !preg_match('/\A[0-9]{1,10}(?:\.[0-9]{1,2})?\z/', (string) $budget))) {
            $fields['budget'] = 'Enter a total budget in BDT with up to two decimal places.';
        }
        $group = $body['group_size'] ?? null;
        $groupSize = is_int($group) || is_string($group) ? filter_var($group, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 1000000,
        ]]) : false;
        if ($groupSize === false) {
            $fields['group_size'] = 'Enter a group size between 1 and 1,000,000.';
        }
        $category = $body['category'] ?? null;
        if (($category !== null || $eventType !== 'service') && !in_array($category, Market::EVENT_CATEGORIES, true)) {
            $fields['category'] = 'Choose an event category.';
        }
        $budgetAlternatives = $body['budget_alternatives'] ?? false;
        if (!is_bool($budgetAlternatives)) {
            $fields['budget_alternatives'] = 'Use true or false for budget alternatives.';
        }
        $dateValue = $body['date'] ?? null;
        $dateMode = $body['date_mode'] ?? 'on';
        $zone = new DateTimeZone(Market::TIME_ZONE);
        $date = is_string($dateValue) && preg_match('/\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z/', $dateValue)
            ? DateTimeImmutable::createFromFormat('!Y-m-d', $dateValue, $zone) : false;
        if ($date === false || $date->format('Y-m-d') !== $dateValue || $date < new DateTimeImmutable('today', $zone)) {
            $fields['date'] = 'Choose today or a future date in Bangladesh.';
        } elseif (!in_array($dateMode, ['on', 'by'], true)) {
            $fields['date'] = 'Choose a specific date or a deadline.';
        }
        foreach (['location' => 120, 'preferences' => 400] as $name => $limit) {
            $value = $body[$name] ?? '';
            if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || mb_strlen(trim($value), 'UTF-8') > $limit) {
                $fields[$name] = "Use up to $limit characters.";
            }
        }

        $response = $response->withHeader('Cache-Control', 'no-store');
        if ($fields !== []) {
            return JsonResponse::write($response, ['error' => [
                'code' => 'validation_error', 'message' => 'Check the event preferences and try again.', 'fields' => $fields,
            ]], 422);
        }

        $connection = Database::connect($this->database);
        $limit = new RateLimitRepository($connection);
        $wait = $limit->consume($request->getAttribute('auth.user')['id'], 'recommendations');
        if ($wait !== null) {
            $minutes = (int) ceil($wait / 60);
            return JsonResponse::write($response->withHeader('Retry-After', (string) $wait), ['error' => [
                'code' => 'rate_limited', 'message' => "You’ve reached the hourly recommendation limit. Try again in about $minutes min.",
            ]], 429);
        }

        $recommendations = new EventRecommendations(new EventRepository($connection));
        $result = $recommendations->find([
            'date' => $date, 'date_mode' => $dateMode, 'group_size' => $groupSize,
            'budget' => $budget === null ? null : (string) $budget, 'category' => $category,
            'location' => trim($body['location'] ?? ''), 'preferences' => trim($body['preferences'] ?? ''),
            'event_type' => $eventType, 'budget_alternatives' => $budgetAlternatives,
        ], $this->gemini->generate(...));

        return JsonResponse::write($response, $result);
    }
}
