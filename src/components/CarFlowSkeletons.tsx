import { Bone, LoadingRegion } from "./common/PageSkeletons";

/**
 * Loading placeholders for the customer booking and inspection flows. Each mirrors its page
 * (pages/CarBooking.tsx, CheckOutPage.tsx, CarInspection.tsx) and keeps the real heading visible.
 * Pass one to CarLoadFallback's skeleton prop.
 */

const Field = ({ tall = false }: { tall?: boolean }) => (
  <div className="space-y-2">
    <Bone className="h-4 w-28" />
    <Bone className={`${tall ? "h-20" : "h-10"} w-full rounded-lg`} />
  </div>
);

const SummaryRows = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex justify-between gap-4">
        <Bone className="h-4 w-16" />
        <Bone className="h-4 w-28" />
      </div>
    ))}
  </div>
);

export const BookingSkeleton = () => (
  <section className="mx-auto max-w-7xl px-4 pt-8 pb-32 lg:pb-12">
    <LoadingRegion label="Loading booking">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Bone className="h-4 w-40" />
        <Bone className="h-6 w-48" />
      </div>
      <h1 className="mt-6 font-heading text-3xl font-bold">Book your rental</h1>
      <Bone className="mt-2 h-4 w-96 max-w-full" />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white lg:col-span-2">
          {/* Vehicle row */}
          <div className="flex flex-col gap-4 bg-gray-50 p-5 sm:flex-row sm:items-center sm:p-6">
            <Bone className="aspect-16/10 w-full shrink-0 rounded-xl sm:w-44" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bone className="h-6 w-1/2" />
              <Bone className="h-4 w-1/3" />
              <div className="flex flex-wrap gap-2 pt-1">
                {Array.from({ length: 4 }).map((_, i) => <Bone key={i} className="h-6 w-20 rounded-full" />)}
              </div>
            </div>
            <Bone className="h-7 w-32 shrink-0" />
          </div>
          {/* Numbered steps */}
          {[2, 2, 1].map((fields, step) => (
            <div key={step} className="space-y-4 border-t border-gray-200 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <Bone className="size-7 shrink-0 rounded-full" />
                <Bone className="h-5 w-44" />
              </div>
              <div className={`grid gap-3 ${fields > 1 ? "sm:grid-cols-2" : ""}`}>
                {Array.from({ length: fields }).map((_, i) => <Bone key={i} className="h-14 w-full rounded-lg" />)}
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit space-y-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <Bone className="h-6 w-40" />
          <SummaryRows />
          <div className="space-y-3 border-t border-gray-200 pt-4">
            <div className="flex justify-between gap-4"><Bone className="h-4 w-28" /><Bone className="h-4 w-16" /></div>
            <div className="flex justify-between gap-4"><Bone className="h-5 w-32" /><Bone className="h-7 w-24" /></div>
          </div>
          <Bone className="h-11 w-full rounded-lg" />
          <div className="space-y-2 border-t border-gray-200 pt-4">
            {Array.from({ length: 3 }).map((_, i) => <Bone key={i} className="h-4 w-5/6" />)}
          </div>
        </aside>
      </div>
    </LoadingRegion>
  </section>
);

export const CheckoutSkeleton = () => (
  <section className="mx-auto max-w-4xl px-4 py-10">
    <LoadingRegion label="Loading checkout">
      <h1 className="mb-6 font-heading text-3xl font-bold">Checkout</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-gray-200 p-5">
          <Bone className="h-6 w-1/2" />
          {["w-2/3", "w-1/2", "w-3/4"].map((width) => <Bone key={width} className={`h-4 ${width}`} />)}
          <Bone className="h-4 w-24" />
        </div>
        <div className="space-y-4 rounded-2xl border border-gray-200 p-5">
          <Bone className="h-6 w-40" />
          <Bone className="h-4 w-1/2" />
          <Bone className="h-8 w-3/4" />
          <Bone className="h-16 w-full rounded-xl" />
          <Bone className="h-11 w-full rounded-lg" />
        </div>
      </div>
    </LoadingRegion>
  </section>
);

/** The right-hand form card only, while existing requests are checked. */
export const InspectionFormSkeleton = () => (
  <div className="space-y-5">
    <div className="flex items-center gap-3">
      <Bone className="size-11 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Bone className="h-6 w-48" />
        <Bone className="h-4 w-2/3" />
      </div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field />
      <Field />
    </div>
    <Field />
    <Field />
    <Field tall />
    <Bone className="h-16 w-full rounded-xl" />
    <div className="flex gap-3">
      <Bone className="h-11 w-24 rounded-lg" />
      <Bone className="h-11 flex-1 rounded-lg" />
    </div>
  </div>
);

export const InspectionSkeleton = () => (
  <section className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:py-10">
    <LoadingRegion label="Loading inspection request" className="space-y-5">
      <Bone className="h-4 w-32" />
      <h1 className="font-heading text-2xl font-bold sm:text-3xl">Request inspection</h1>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <Bone className="aspect-video w-full rounded-xl" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((_, i) => <Bone key={i} className="aspect-video w-full" />)}
          </div>
          <div className="space-y-3 rounded-xl border border-gray-200 p-5 shadow-sm">
            <Bone className="h-6 w-2/3" />
            <Bone className="h-5 w-32" />
            <Bone className="h-4 w-40" />
            <div className="border-t border-gray-100 pt-3"><Bone className="h-4 w-1/2" /></div>
            <Bone className="h-4 w-1/3" />
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-gray-200 p-4 shadow-sm sm:p-6">
          <InspectionFormSkeleton />
        </div>
      </div>
    </LoadingRegion>
  </section>
);

/** Mirrors pages/ContactDealer.tsx: car card, message form beside the dealer sidebar, feature strip. */
export const ContactDealerSkeleton = () => (
  <section className="max-w-7xl mx-auto px-4 py-10">
    <LoadingRegion label="Loading dealer contact">
      <h1 className="text-2xl md:text-4xl font-bold font-heading">Contact Dealer</h1>
      <p className="text-gray-600 mt-2">Send a message to the dealer about this car</p>

      <div className="flex flex-col lg:flex-row items-start gap-8 mt-8 border border-gray-200 rounded-md p-4 lg:p-6">
        <Bone className="aspect-3/2 w-full lg:w-96 shrink-0" />
        <div className="flex-1 w-full space-y-4">
          <Bone className="h-8 w-1/2" />
          <Bone className="h-6 w-36" />
          <div className="flex flex-wrap gap-4 md:gap-6">
            {Array.from({ length: 4 }).map((_, i) => <Bone key={i} className="h-5 w-20" />)}
          </div>
          <div className="border-t border-gray-200 pt-4"><Bone className="h-4 w-32" /></div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 mt-6">
        <div className="w-full lg:flex-2 space-y-5 border border-gray-200 rounded-2xl px-4 sm:px-6 py-6">
          <Bone className="h-7 w-56" />
          <Bone className="h-4 w-2/3" />
          <Field />
          <Field />
          <Field />
          <Field tall />
          <Bone className="h-14 w-full" />
          <Bone className="h-11 w-full rounded-lg" />
        </div>

        <div className="w-full lg:flex-1 space-y-4">
          <div className="space-y-3 border border-gray-200 rounded-2xl px-6 py-4">
            <Bone className="h-6 w-32" />
            <Bone className="h-5 w-40" />
            <Bone className="h-4 w-1/2" />
            <Bone className="h-4 w-3/4" />
          </div>
          <div className="space-y-3 border border-gray-200 rounded-2xl px-6 py-4">
            <Bone className="h-5 w-44" />
            {Array.from({ length: 4 }).map((_, i) => <Bone key={i} className="h-4 w-5/6" />)}
          </div>
          <div className="space-y-3 border border-gray-200 rounded-2xl px-6 py-4">
            <div className="flex items-center gap-3">
              <Bone className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2"><Bone className="h-4 w-24" /><Bone className="h-3 w-2/3" /></div>
            </div>
            <Bone className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 border border-gray-200 rounded-2xl p-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-start gap-4">
            <Bone className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2"><Bone className="h-4 w-24" /><Bone className="h-3 w-full" /></div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  </section>
);
