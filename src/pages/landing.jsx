import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useState} from "react";
import {useNavigate} from "react-router-dom";
import FloatingShapes from "@/components/floating-shapes";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const LandingPage = () => {
  const [longUrl, setLongUrl] = useState("");
  const navigate = useNavigate();

  const handleShorten = (e) => {
    e.preventDefault();
    if (longUrl) navigate(`/auth?createNew=${longUrl}`);
  };

  return (
    <div className="relative flex flex-col items-center pb-16">
      <FloatingShapes />

      {/* Massive background typography */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 left-1/2 z-0 -translate-x-1/2 select-none whitespace-nowrap font-display text-[26vw] leading-none text-max-purple/15 md:text-[14rem]"
      >
        GO! GO!
      </span>

      <h2 className="relative z-10 my-10 text-center font-heading text-5xl font-black uppercase leading-none tracking-tighter text-white text-shadow-triple sm:my-16 sm:text-6xl lg:text-8xl">
        The only URL{" "}
        <span className="text-gradient">Shortener</span>
        <br />
        you&rsquo;ll ever need! 👇
      </h2>

      <form
        onSubmit={handleShorten}
        className="relative z-10 flex w-full flex-col gap-3 sm:h-14 sm:flex-row md:w-2/3"
      >
        <Input
          type="url"
          placeholder="Enter your loooong URL"
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          className="h-14 flex-1 py-0"
        />
        <Button type="submit" className="h-14" variant="destructive">
          Shorten! 🚀
        </Button>
      </form>

      {/* Banner in a tilted polaroid frame */}
      <div className="relative z-10 my-11 w-full rotate-2 transition-transform duration-500 ease-out hover:rotate-1 hover:scale-[1.01] md:px-11">
        <img
          src="/banner1.jpg"
          className="w-full rounded-3xl border-8 border-max-yellow shadow-multi-lg"
          alt="Trimly app preview"
        />
        <span
          aria-hidden="true"
          className="absolute -top-6 right-8 rotate-12 rounded-full border-4 border-dashed border-max-cyan bg-max-bg px-5 py-2 font-display text-xl tracking-wider text-max-cyan shadow-glow md:text-2xl"
        >
          100% FREE!
        </span>
      </div>

      <section className="relative z-10 w-full md:px-11">
        <h3 className="mb-8 text-center font-heading text-4xl font-black uppercase tracking-tight text-max-yellow text-shadow-double md:text-5xl">
          FAQs ❓
        </h3>
        <Accordion
          type="multiple"
          collapsible
          className="rounded-3xl border-4 border-solid border-max-magenta/60 bg-max-muted/60 p-4 backdrop-blur-sm md:p-8"
        >
          <AccordionItem value="item-1">
            <AccordionTrigger>
              How does the Trimly URL shortener works?
            </AccordionTrigger>
            <AccordionContent>
              When you enter a long URL, our system generates a shorter version
              of that URL. This shortened URL redirects to the original long URL
              when accessed.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>
              Do I need an account to use the app?
            </AccordionTrigger>
            <AccordionContent>
              Yes. Creating an account allows you to manage your URLs, view
              analytics, and customize your short URLs.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-3">
            <AccordionTrigger>
              What analytics are available for my shortened URLs?
            </AccordionTrigger>
            <AccordionContent>
              You can view the number of clicks, geolocation data of the clicks
              and device types (mobile/desktop) for each of your shortened URLs.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
};

export default LandingPage;
