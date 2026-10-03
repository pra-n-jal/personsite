import Link from "next/link";

const contentMap: Record<string, any> = {
  "avid-cannibal": {
    title: "Avid Cannibal, not practising",
    image: "/avid-cannibal.png",
    text: `last month i had a scar from a scratch from some corner of some metal monstrosity. I think it was an aircon but I pierce a crevice inside the backside of my hand, it was long— not too long but long enough to bleed. It was hurting, obviously; but i sat there for a while. I liked the color, it had been too long since i last bled, and saw the meat under my skin. I am not very fond of meat, I dont think it tastes as good as people claim but i’ll have it if someone offers. I think eating meat is a sacrificial sin that imparts its karmic debt equally, on both the consumer and the dead. I like scars.

i have too many, too many and too much. I think staring into oneself is not merely and ontological or a metaphysical question but also a physically bloody one. So i sat there as the fluid of my hand bled slowly, imparting layer of faded redness with a smell i can only describe as something rotting. But it isnt rotting, its fresh blood. It doesnt get any more different and antonymous than rotting, its literally alive. Blood is not the best part about ripping something open, its more about impermanance. I am not a masochist, i hope, but i think scars healed by themselves is an indication from god over how if i break i’ll come back.

I’ll come back but there it would be, it would remain and perserve—the sign of my wrong, of my mistake…of my sin. Who am i to dabble with this body that god gave me, how must i scratch and tattoo myself with a kitchen knife? how must i nibble at my own bones, to taste something else than the gnarly sweat and filthy blood?

who am i`
  }
};

export default async function SermonPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const data = contentMap[resolvedParams.slug] || {
    title: "Untitled",
    image: "/avid-cannibal.png",
    text: "There is nothing here yet."
  };

  return (
    <main className="min-h-screen bg-[#f4f4f4] py-16 px-8">
      <div className="w-full max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-serif font-bold mb-12 tracking-tighter">{data.title}</h1>
        <div className="text-lg md:text-xl font-serif leading-relaxed space-y-6 text-gray-800">
          {data.text.split("\n\n").map((para: string, i: number) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </div>
    </main>
  );
}
