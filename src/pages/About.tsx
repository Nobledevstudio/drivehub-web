import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, CarFront, MapPin, Store } from "lucide-react";
import { assets } from "../assets/asset";
import { buttonClasses } from "../components/ui/buttonStyles";
import { useSessionUser } from "../services/authServices";

const pathways = [
  {
    icon: CarFront, title: "Buy a car", action: "See cars for sale", to: "/listings?listingType=buy",
    text: "Save your favourites, meet the dealer for an inspection and review their offer before you pay.",
  },
  {
    icon: CalendarDays, title: "Rent a car", action: "Find a rental", to: "/listings?listingType=rent",
    text: "Compare daily rates, choose your dates and check the rental subtotal before requesting a booking.",
  },
  {
    icon: Store, title: "Sell as a dealer", action: "Join as a dealer", to: "/sign-up",
    text: "List your inventory, respond to enquiries and manage inspections, bookings and sales from your dashboard.",
  },
];

export default function About() {
  const user = useSessionUser();
  const dealer = user?.role === "dealer";
  const label = "flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-brand-text before:h-0.5 before:w-8 before:bg-brand";
  return <main className="text-gray-900">
    <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 md:py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-10 lg:py-20">
      <div>
        <p className={label}>About DriveHub</p>
        <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl lg:text-5xl xl:text-6xl">
          Find your car.<br/>Know your <span className="relative inline-block">dealer.
            <svg aria-hidden="true" viewBox="0 0 200 14" className="absolute -bottom-2 left-0 w-full fill-brand">
              <path d="M1 10Q82 -7 199 6Q106 5 3 14Z"/>
            </svg>
          </span>
        </h1>
        <p className="mt-7 max-w-lg leading-relaxed text-gray-600 sm:text-lg">
          DriveHub connects people across Nigeria with local dealers. Compare cars for sale or rent, ask questions and arrange a visit in one place.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/listings" className={buttonClasses()}>Explore vehicles <ArrowRight size={18}/></Link>
          <Link to="/contact-us" className={buttonClasses({variant:"neutral"})}>Contact us</Link>
        </div>
      </div>
      <div className="relative isolate mx-auto aspect-[1.48] w-full max-w-xl">
        <div aria-hidden="true" className="absolute inset-y-[5%] left-1/2 -z-10 aspect-square -translate-x-1/2 rounded-full bg-linear-to-b from-amber-300 to-brand ring-1 ring-amber-200 ring-offset-8 ring-offset-white"/>
        <div aria-hidden="true" className="absolute inset-x-[9%] bottom-[15%] -z-10 h-[8%] rounded-[50%] bg-black/40 blur-xl"/>
        <img src={assets.about_img} className="size-full object-contain" alt="Black Lexus SUV" fetchPriority="high"/>
      </div>
    </section>

    <section className="border-y border-gray-100 bg-gray-50">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 md:grid-cols-2 lg:gap-16 lg:py-16">
        <figure className="relative overflow-hidden rounded-2xl">
          <img src={assets.our_story} alt="The waterfront and roads of Lagos" loading="lazy" className="aspect-[3/2] w-full object-cover"/>
          <figcaption className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium shadow-sm">
            <MapPin size={16} className="text-brand-text"/> Lagos, Nigeria
          </figcaption>
        </figure>
        <div>
          <p className={label}>Our story</p>
          <h2 className="mt-4 max-w-lg font-heading text-3xl font-bold tracking-tight lg:text-4xl">A clearer way to buy and rent cars in Nigeria</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-gray-600">
            <p>Finding a car often means chasing listings, calling different dealers and trying to work out which details are still accurate. We built DriveHub to bring those conversations and decisions together.</p>
            <p>Dealers submit their listings for review. You can check vehicle details, contact the dealer and request an inspection before agreeing on a price. For rentals, your dashboard keeps dates, pickup details and payment status together.</p>
          </div>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 py-14 lg:py-20">
      <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">What brings you to DriveHub?</h2>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {pathways.map(({icon:Icon,title,text,to,action}) => {
          const inventory = dealer && to === "/sign-up";
          return <Link key={to} to={inventory ? "/dealer/vehicles" : to}
            className="group flex flex-col items-start rounded-2xl border border-gray-200 p-6 shadow-sm transition hover:border-amber-400 hover:shadow-md focus-visible:ring-2 focus-visible:ring-amber-500">
            <span className="rounded-xl bg-amber-50 p-3 text-brand-text"><Icon size={24}/></span>
            <h3 className="mt-5 font-heading text-xl font-bold">{title}</h3>
            <p className="mb-6 mt-2 leading-relaxed text-gray-600">{text}</p>
            <span className="mt-auto flex items-center gap-2 text-sm font-semibold text-brand-text">{inventory ? "My vehicles" : action}
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1"/>
            </span>
          </Link>;
        })}
      </div>
    </section>
  </main>;
}
