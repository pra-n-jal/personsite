import Canvas from "@/components/Canvas";
import Link from "next/link";

// Just some placeholder content depending on slug
const contentMap: Record<string, any> = {
  "avid-cannibal": {
    title: "Avid Cannibal, not practising",
    image: "/avid-cannibal.png",
    text: `last month i had a scar from a scratch from some corner of some metal monstrosity. I think it was an aircon but I pierce a crevice inside the backside of my hand, it was long— not too long but long enough to bleed. It was hurting, obviously; but i sat there for a while. I liked the color, it had been too long since i last bled, and saw the meat under my skin. I am not very fond of meat, I dont think it tastes as good as people claim but i’ll have it if someone offers. I think eating meat is a sacrificial sin that imparts its karmic debt equally, on both the consumer and the dead. I like scars.

i have too many, too many and too much. I think staring into oneself is not merely and ontological or a metaphysical question but also a physically bloody one. So i sat there as the fluid of my hand bled slowly, imparting layer of faded redness with a smell i can only describe as something rotting. But it isnt rotting, its fresh blood. It doesnt get any more different and antonymous than rotting, its literally alive. Blood is not the best part about ripping something open, its more about impermanance. I am not a masochist, i hope, but i think scars healed by themselves is an indication from god over how if i break i’ll come back.

I’ll come back but there it would be, it would remain and perserve—the sign of my wrong, of my mistake…of my sin. Who am i to dabble with this body that god gave me, how must i scratch and tattoo myself with a kitchen knife? how must i nibble at my own bones, to taste something else than the gnarly sweat and filthy blood?

who am i`
  },
  "i-am-grotesque": {
    title: "I am grotesque and I want to kiss her",
    image: "/i-am-grotesque.png",
    text: `The patterns on the right edge of my elbow weren't etched by me stumbling over a dozen stairs and falling into a crooked corner of the stairs, i carved it out. I like the rawness of blood, i like the rot and smell and flesh and meat-not meat. Meat is far too materialistic for my objective view of this subjective reality that I experience through a lens of a broken and barren man.

I want to touch her skin like no man could ever dream of touching.

The when of where of what I have seen inside flesh stays unknown. I didn't cu tit because of some exquisite sorrow or some lamentation in yearning, it was just desire. For as long as I have lived I have torn open all things I could get my hand on, machines, toys, people, fabric, and often times my very sense of reality.

I want to melt my lips into hers.

The schizoid sips the tea from his oedipalised fetishisation of culture and tradition masked as a political philosophy and stance.

I want to be silent.

None of it means anything yet it captures it all. The patterns repeat like denim clothes— which don't have repeating patterns. I think I have tore open myself far too many times to not hate evryone else I couldnt. My misanthropy is a symptom of pervert absintence that is forced.

I want to tear her lips open and take her tongue in my mouth.

Will the man of this century die rotting in his cabin, trying to churn out the next greatest post that makes me click, click, click, click, scroll, like, scroll on? Will the man that could kill the bourgeoisie oppressive state sleep under the shed of a fast food chain stall? Will the man that was supposed to strangle me to death as my dreams always showed just… dead? And why am I alive when he always told me I wouldn't make it this far? Why am I nibbling at my own skin? Why am I sinking my teeth into this tender hands of god's image?

Do you know I killed god? Do you know God was mastrubating when I found him? Do you know the smell matched the glutton I saw in the mirror? Do you know that he left us? Are you intersted in buying a different god? Are you intersted in fucking me? Am i dying, or is it just the way I should rot? I think I killed him and I shouldn't have…not god but someone else. I don't think I was great, I think I lied. I think I love you. I think I died. I think I met another man with my face today with a different nose, lips, cheeks, eyes, ears, eyebrows and skin. I think I met another woman with my face today with a different nose, lips, cheeks, eyes, ears, eyebrows and skin.I think I met another child with my face today with a different nose, lips, cheeks, eyes, ears, eyebrows and skin.

I think I want to lick her skin off of her.`
  }
};

export default async function SermonPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const data = contentMap[resolvedParams.slug] || {
    title: "Untitled",
    image: "https://images.unsplash.com/photo-1594913221980-df83d7350711?auto=format&fit=crop&q=80&w=2000",
    text: "There is nothing here yet."
  };

  return (
    <Canvas pageName={`sermon-${resolvedParams.slug}`}>
      {/* 
        This is the essay structure. 
        It sits at 0,0 on the infinite canvas and moves when you pan!
        We add "no-pan" class so highlighting text doesn't drag the canvas around.
      */}
      <div className="w-full max-w-4xl mx-auto pt-20 px-8 pb-[1000px] no-pan">
        
        <Link href="/sermons" className="inline-block mb-12 font-sans text-sm font-bold border border-black px-4 py-2 hover:bg-black hover:text-white transition-colors">
          ← BACK TO SERMONS
        </Link>
        
        {/* Header Image */}
        <div className="w-full h-[400px] md:h-[600px] overflow-hidden mb-16 relative">
          <img 
            src={data.image} 
            alt="Banner" 
            className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000" 
          />
        </div>

        {/* Text */}
        <h1 className="text-5xl md:text-7xl font-serif font-bold mb-16 tracking-tighter">
          {data.title}
        </h1>
        
        <div className="text-xl md:text-2xl font-serif leading-loose space-y-8 text-gray-800">
          {data.text.split("\n\n").map((para: string, i: number) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        
      </div>
    </Canvas>
  );
}
