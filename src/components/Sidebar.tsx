'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils-client';

const navItems = [
  { href: '/app/dashboard', label: 'Tableau de bord' },
  { href: '/app/vaults', label: 'Coffres Discipline' },
  { href: '/app/subscription', label: 'Abonnement' },
  { href: '/app/penalties', label: 'Pénalités' },
  { href: '/app/settings', label: 'Paramètres' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="w-64 border-r border-gray-200 bg-gray-50 p-4">
      <ul className="space-y-2">
        {navItems.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={cn(
                'block rounded px-3 py-2 text-sm font-medium transition-colors',
                pathname === item.href
                  ? 'bg-primary text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
