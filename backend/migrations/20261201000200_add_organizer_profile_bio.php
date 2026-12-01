<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class AddOrganizerProfileBio extends AbstractMigration
{
    public function change(): void
    {
        $this->table('organizer_profiles')
            ->addColumn('bio', 'string', ['limit' => 600, 'null' => true])
            ->update();
    }
}
