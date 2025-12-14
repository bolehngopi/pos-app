<?php

namespace App\Enums;

enum UserRoleEnum: string
{
    case CASHIER = 'cashier';
    case CUSTOMER = 'customer';

    public static function labels(): array
    {
        return [
            self::CASHIER->value => 'Cashier',
            self::CUSTOMER->value => 'Customer',
        ];
    }

    public function label(): string
    {
        return self::labels()[$this->value];
    }
}
