<?php

namespace App\Http\Middleware;

use App\Enums\UserRoleEnum;
use Closure;
use Illuminate\Http\Request;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        if (empty($roles)) {
            throw new InvalidArgumentException('Missing required role parameter for role middleware.');
        }

        $allowedRoles = array_map(function (string $role) {
            $enum = UserRoleEnum::tryFrom($role);

            if (! $enum) {
                throw new InvalidArgumentException("Unknown user role [{$role}] provided to role middleware.");
            }

            return $enum;
        }, $roles);

        if (! in_array($user->role, $allowedRoles, true)) {
            abort(403);
        }

        return $next($request);
    }
}
