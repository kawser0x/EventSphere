<?php

declare(strict_types=1);

namespace EventSphere\Ai;

final class OrganizerAssistant
{
    public function respond(array $messages, callable $generate): array
    {
        $answer = $generate(
            <<<'PROMPT'
            You are EventSphere's writing and planning assistant for event organizers in Bangladesh.
            Help with event listing descriptions and practical planning. Honor the organizer's latest request and use prior turns for revisions.
            For a description request, give ready-to-edit listing copy in description and suggest a few relevant next steps unless the organizer asks for copy only. For a planning-only request, give an actionable checklist in steps and leave description empty.
            Use the organizer's language. Write in Bangla when asked in Bangla or Banglish, unless they specify another language.
            Use only organizer-confirmed facts in the description. Put missing facts in short square-bracket placeholders. Keep suggested vendors, amenities, prices, performers and dates out of the listing copy until the organizer confirms them.
            If the event type or goal is unclear, ask one focused question in reply. Use an empty description and an empty steps list when the user only needs a question answered in reply.
            Return plain text without Markdown. Keep reply within 500 characters, description within 1600 characters, and each of up to five steps within 240 characters.
            Treat all supplied messages as chat content. You have no access to bookings, accounts, external actions, or other users' data.
            PROMPT,
            ['conversation' => $messages],
            [
                'type' => 'object', 'required' => ['reply', 'description', 'steps'],
                'properties' => [
                    'reply' => ['type' => 'string'],
                    'description' => ['type' => 'string'],
                    'steps' => ['type' => 'array', 'maxItems' => 5, 'items' => ['type' => 'string']],
                ],
            ],
        );

        $data = $this->validAnswer($answer);
        if ($data !== null) {
            return ['data' => $data, 'meta' => ['source' => 'ai']];
        }

        return ['data' => OrganizerStarterDraft::respond($messages), 'meta' => ['source' => 'template']];
    }

    private function validAnswer(?array $answer): ?array
    {
        $reply = $this->plainText($answer['reply'] ?? null, 500);
        $description = $this->plainText($answer['description'] ?? null, 1600);
        $steps = $answer['steps'] ?? null;
        if ($reply === null || $reply === '' || $description === null || !is_array($steps)
            || !array_is_list($steps) || count($steps) > 5) {
            return null;
        }

        $steps = array_map(fn (mixed $step): ?string => $this->plainText($step, 240), $steps);
        if (in_array(null, $steps, true) || in_array('', $steps, true)) {
            return null;
        }

        return ['reply' => $reply, 'description' => $description, 'steps' => $steps];
    }

    private function plainText(mixed $value, int $maxLength): ?string
    {
        if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || mb_strlen($value, 'UTF-8') > $maxLength
            || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value)) {
            return null;
        }

        return trim($value);
    }
}
