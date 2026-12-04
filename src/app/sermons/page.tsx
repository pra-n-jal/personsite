import Link from "next/link";

export default function SermonsIndex() {
  return (
    <main className="min-h-screen bg-[#f4f4f4] flex flex-col items-center justify-center font-serif">
      <div className="max-w-2xl w-full px-8">
        <h1 className="text-6xl font-bold mb-16 tracking-tighter">Sermons.</h1>
        <ul className="text-2xl space-y-6">
          <li>
            <Link href="/sermons/avid-cannibal" className="hover:italic transition-all">
              1. Avid Cannibal, not practising
            </Link>
          </li>
          <li>
            <Link href="/sermons/i-am-grotesque" className="hover:italic transition-all">
              2. I am grotesque and I want to kiss her
            </Link>
          </li>
          <li>
            <Link href="/sermons/anthropology-1" className="hover:italic transition-all">
              3. Anthropology_1.txt
            </Link>
          </li>
          <li>
            <Link href="/sermons/non-fiction-addressal" className="hover:italic transition-all">
              4. non fiction addressal from *******
            </Link>
          </li>
        </ul>
        <Link href="/" className="mt-20 inline-block font-sans text-sm font-bold border border-black px-4 py-2 hover:bg-black hover:text-white transition-colors">
          RETURN
        </Link>
      </div>
    </main>
  );
}
