<?php

namespace App\Concerns;

use App\Enums\UserRoleEnum;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

trait ResolvesCustomerUser
{
    protected function resolveCustomerUser(?string $name, ?string $email): ?User
    {
        if (blank($email)) {
            return null;
        }

        $user = User::where('email', $email)->first();

        if ($user) {
            $updates = [];

            if ($name && blank($user->name)) {
                $updates['name'] = $name;
            }

            if ($user->role !== UserRoleEnum::CUSTOMER) {
                $updates['role'] = UserRoleEnum::CUSTOMER;
            }

            if ($updates) {
                $user->update($updates);
            }

            return $user;
        }

        $base = Str::slug($name ?: Str::before($email, '@')) ?: 'customer';
        $username = $base;
        $counter = 1;

        while (User::where('username', $username)->exists()) {
            $username = $base . $counter;
            $counter++;
        }

        return User::create([
            'name' => $name,
            'username' => $username,
            'email' => $email,
            'password' => Hash::make(Str::random(16)),
            'role' => UserRoleEnum::CUSTOMER->value,
        ]);
    }
}
