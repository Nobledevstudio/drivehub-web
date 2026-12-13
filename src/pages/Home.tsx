import Hero from "../components/Hero"
import WhyChoose from "../components/WhyChoose"
import HowItWorks from "../components/HowItWorks"
import StatsSection from "../components/StatsSection"
import TestimonialsSection from "../components/Testimonials"
import FeaturedCars from "../components/FeaturedCars"
import HotDeals from "../components/HotDeals"
import { useCarSearch } from "../hooks/useCar"

const FEATURED_QUERY = { limit: "8" }
const HOT_DEALS_QUERY = { hotDeal: "true", limit: "4" }

export const Home = () => {
  // Newest available cars, and available cars marked as hot deals.
  const featured = useCarSearch(FEATURED_QUERY)
  const hotDeals = useCarSearch(HOT_DEALS_QUERY)

  return (
    <div className="flex flex-col min-h-screen over-flow-x-hidden">
      <main className="grow">
        <div className="max-w-7xl mx-auto px-4">
            <Hero/>
            <WhyChoose/>
            <FeaturedCars cars={featured.cars} loading={featured.loading}/>
            <HowItWorks/>
            <HotDeals cars={hotDeals.cars} loading={hotDeals.loading}/>
            <StatsSection/>
            <TestimonialsSection/>
        </div>
      </main>

    </div>
  )
}