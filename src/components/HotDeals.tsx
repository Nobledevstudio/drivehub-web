import type { CarItem } from "../data/carData"
import Car from "./Car"
import CarGridSkeleton from "./CarGridSkeleton"

interface HotDealsProps {
  cars: CarItem[]
  loading: boolean
}

const HotDeals = ({ cars, loading }: HotDealsProps) => {

     const isHotDeal  = cars

     // No deals to show: leave the section out rather than show an empty heading.
     if (!loading && isHotDeal.length === 0) return null

  return (
    <section className='w-full py-20 lg:py-28'>
             
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight font-heading">
            Hot <span className="text-amber-500">Deals</span>
          </h2>

          <p className="text-gray-600 mt-4 text-base md:text-lg font-sans">
            Unbeatable offers on top cars — grab them before they're gone!
          </p>
        </div>
         {loading ? <CarGridSkeleton /> : (
         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {isHotDeal.map((car)=>(
              <Car key={car._id} car={car}/>
            ))}
        </div>
         )}
     </section>   
  )
}

export default HotDeals