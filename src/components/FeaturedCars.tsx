import { Link } from "react-router-dom"
import type { CarItem } from "../data/carData"
import Car from "./Car"
import CarGridSkeleton from "./CarGridSkeleton"

interface FeaturedCarsProps {
  cars: CarItem[]
  loading: boolean
}

const FeaturedCars = ({ cars, loading }: FeaturedCarsProps) => {
  // The server returns the newest available listings (see Home).
  const featured = cars

  return (
     <section className='w-full py-16 lg:py-20'>
             
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight font-heading">
            Featured <span className="text-amber-500">Cars</span>
          </h2>

          <p className="text-gray-600 mt-4 text-base md:text-lg font-sans">
            Handpicked vehicles from top brands — all verified and ready for you to drive.
          </p>
        </div>
         
         {loading ? (
           <CarGridSkeleton />
         ) : featured.length === 0 ? (
           <p className="text-center text-gray-500 font-sans">
             No vehicles are listed right now. Please check back soon.
           </p>
         ) : (
           <>
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
               {featured.map((car)=>(
                 <Car key={car._id} car={car}/>
               ))}
             </div>
             <div className="text-center mt-10">
               <Link to="/listings" className="text-sm font-medium text-brand-text hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
                 View all cars →
               </Link>
             </div>
           </>
         )}
     </section>
  )
}

export default FeaturedCars