import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-6xl font-black bg-gradient-to-r from-[#1F2937] to-[#10B981] bg-clip-text text-transparent mb-4">
          404
        </h1>
        <h2 className="text-3xl font-bold mb-4 text-gray-800">Page non trouvée</h2>
        <p className="text-gray-600 mb-8 text-lg">
          La page que vous recherchez n'existe pas ou a été supprimée.
        </p>
        <Link
          href="/"
          className="inline-block px-8 py-3 bg-gradient-to-r from-[#10B981] to-[#FCD34D] text-black font-bold rounded-lg hover:shadow-lg transition"
        >
          Retourner à l'accueil
        </Link>
      </div>
    </div>
  );
}
