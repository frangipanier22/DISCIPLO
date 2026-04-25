'use client';

import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function Header() {
  const { data: session } = useSession();
  const router = useRouter();

  return (
    <header className="border-b border-gray-200 bg-white px-6 py-4">
      <div className="flex items-center justify-between">
        <Link href="/app/dashboard" className="text-2xl font-bold text-primary">
          Coffres Discipline
        </Link>
        
        <div className="flex items-center gap-4">
          {session?.user?.name && (
            <span className="text-sm text-gray-600">{session.user.name}</span>
          )}
          <button
            onClick={() => signOut({ redirect: true, callbackUrl: '/' })}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Déconnexion
          </button>
        </div>
      </div>
    </header>
  );
}
