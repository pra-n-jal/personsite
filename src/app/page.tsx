import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="w-fit max-w-4xl">
        <div className="flex flex-col items-center mb-12">
          <div className="w-[350px] h-[350px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/profile.png" alt="Profile" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col pt-6 text-center">
            <h2 className="text-3xl font-bold uppercase tracking-wide mb-4">ABOUT ME</h2>
            <div className="flex flex-col gap-2 text-xl">
              <div>name: PJ</div>
              <div>last project: nothing</div>
              <div>future projects/ideas: nothing</div>
              <div>when did i last do something: never</div>
              <div>if you think you saw me: you didnt</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
