import Link from "next/link";

export default function SermonsIndex() {
  return (
    <main className="min-h-screen bg-[#f4f4f4] flex flex-col items-center justify-center font-serif">
      <div className="max-w-xl w-full px-8">
        <h1 className="text-5xl font-bold mb-12 tracking-tighter">Sermons.</h1>
        <ul className="text-xl space-y-4">
          <li>
            <Link href="/sermons/avid-cannibal">
              1. Avid Cannibal, not practising
            </Link>
          </li>
          <li>
            <Link href="/sermons/i-am-grotesque">
              2. I am grotesque and I want to kiss her
            </Link>
          </li>
        </ul>
      <Link href="/" className="mt-16 inline-block font-sans text-sm font-bold border border-black px-4 py-2 hover:bg-black hover:text-white transition-colors">
          RETURN
        </Link>
      </div>
    </main>
  );
}
