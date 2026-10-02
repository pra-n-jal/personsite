import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-10">
      <div className="w-fit max-w-5xl">
        {/* Top block: Image + Text */}
        <div className="flex flex-col md:flex-row gap-12 items-start mb-16">
          {/* Left side: Static Portrait */}
          <div className="w-[400px] h-[400px] flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/profile.png"
              alt="Profile"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Right side: About me */}
          <div className="flex flex-col pt-4">
            <h2 className="text-4xl mb-4 font-bold uppercase tracking-wide">
              ABOUT ME
            </h2>
            <div className="flex flex-col gap-2 text-2xl">
              <div>name: PJ</div>
              <div>name: PJ</div>
              <div>last project:nothing</div>
              <div>future projects/ideas: nothing</div>
              <div>when did i last do something: never</div>
              <div>if you think you saw me: you didnt</div>
              <div>helooooo</div>
            </div>
          </div>
        </div>

        {/* Bottom block: Links */}
        <div className="flex justify-between items-center w-full font-bold text-4xl">
          <Link href="/grim" className="hover:text-gray-500 transition-colors">
            grim
          </Link>
          <Link href="/spectacle" className="hover:text-gray-500 transition-colors">
            spectacle
          </Link>
          <Link href="/sermons" className="hover:text-gray-500 transition-colors">
            sermons
          </Link>
          <Link href="/sinphony" className="hover:text-gray-500 transition-colors">
            sinphony
          </Link>
        </div>
      </div>
    </main>
  );
}
