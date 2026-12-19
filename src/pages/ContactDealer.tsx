import { api } from "../services/api";
import { getCurrentUser } from "../services/authServices";
import { SaveVehicle } from "../components/VehicleTools";
import { formatNaira } from "../utils/carFilters";
import Button from "../components/ui/Button";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useCar } from "../hooks/useCar";
import CarLoadFallback from "../components/CarLoadFallback";
import { ContactDealerSkeleton } from "../components/CarFlowSkeletons";
import {
  BadgeDollarSign,
  Car,
  ChevronDown,
  Fuel,
  Headset,
  Lock,
  MapPin,
  MessageSquareMore,
  Palette,
  SendIcon,
  Settings,
  Shield,
  ShieldCheck,
  User,
  User2Icon,
  Users,
} from "lucide-react";
import { ReactCountryFlag } from "react-country-flag";
import { useState } from "react";

const ContactDealer = () => {
  const [countryCode, setCountryCode] = useState("+234");
  const [notes, setNotes] = useState("");
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const maxLength = 500;
  const { id } = useParams();
  const { car, state, reload } = useCar(id);

  if (state !== "ready" || !car) {
    return (
      <CarLoadFallback
        state={state === "ready" ? "not-found" : state}
        onRetry={reload}
        skeleton={<ContactDealerSkeleton />}
      />
    );
  }

  if (car.status === "sold") return <Navigate to={`/car/${id}`} replace />;
  const price =
    car.listingType === "rent" ? car.pricing?.rent : car.pricing?.buy;

  return (
    <section className="max-w-7xl mx-auto px-4 py-10">
      {/* Header */}
      <h1 className="text-2xl md:text-4xl font-bold font-heading">
        Contact Dealer
      </h1>

      <p className="text-gray-600 mt-2">
        Send a message to the dealer about this car
      </p>

      {/* CAR + INFO SECTION */}
      <div className="flex flex-col lg:flex-row items-start gap-8 mt-8 border border-gray-200 rounded-md p-4 lg:p-6">
        {/* Car Image */}
        <div className="relative w-full lg:w-auto">
          <SaveVehicle id={car._id} />
          <img
            src={car.images?.[0]?.url || "https://placehold.co/600x400"}
            alt={car.brand}
            className="w-full lg:w-96 object-cover rounded-md"
          />
        </div>

        {/* Car Info */}
        <div className="flex-1 w-full">
          <h2 className="text-2xl md:text-3xl font-semibold mb-4 font-heading">
            {car.brand} {car.model}
          </h2>

          {/* Price */}
          <p className="mb-4 text-xl font-semibold text-brand-text">
            {price
              ? formatNaira(price) +
                (car.listingType === "rent" ? " / day" : "")
              : "Price on request"}
          </p>

          {/* Specs */}
          <div className="flex flex-wrap gap-4 md:gap-6 mb-6 text-sm">
            <div className="flex items-center gap-2">
              <Fuel size={18} /> {car.fuel}
            </div>

            <div className="flex items-center gap-2">
              <Settings size={18} /> {car.transmission}
            </div>

            <div className="flex items-center gap-2">
              <Palette size={18} /> {car.color}
            </div>

            <div className="flex items-center gap-2">
              <Users size={18} /> {car.seats} Seats
            </div>
          </div>

          {/* Location + Save */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-200 pt-4">
            <p className="flex items-center gap-2 text-gray-600 text-sm">
              <MapPin size={18} />
              {car.location}
            </p>
          </div>
        </div>
      </div>

      {/* CONTACT + DEALER SECTION */}
      <div className="flex flex-col lg:flex-row gap-6 mt-6">
        {/* CONTACT FORM */}
        <div className="w-full lg:flex-2 border border-gray-200 rounded-2xl px-4 sm:px-6 py-6">
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (busy) return;
              const phone = String(
                new FormData(event.currentTarget).get("phone") ?? "",
              ).trim();
              setBusy(true);
              try {
                await api.post("/vehicle-requests", {
                  kind: "message",
                  carId: id,
                  notes,
                  phone: phone ? countryCode + phone : "",
                });
                navigate("/customer/inspections", { replace: true });
              } catch {
                setError("Could not send your message. Please try again.");
                setBusy(false);
              }
            }}
          >
            <h3 className="text-xl md:text-2xl font-semibold mb-2 font-heading">
              <SendIcon
                size={20}
                className="text-amber-500 inline-block mr-2"
              />
              Send a Message
            </h3>

            <p className="text-sm text-gray-700 mb-4">
              Fill out the form below and the dealer will get back to you
              shortly
            </p>

            {/* Name */}
            <div className="flex flex-col mt-4">
              <label className="text-sm font-medium">Full Name</label>

              <div className="relative mt-1">
                <User
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={18}
                />
                <input
                  type="text"
                  value={user?.name ?? ""}
                  readOnly
                  aria-label="Full name"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-400 outline-none"
                />
              </div>
            </div>

            {/* Phone */}
            <div className="flex flex-col my-5">
              <label className="text-sm font-medium">Phone</label>

              <div className="flex items-center border border-gray-300 rounded-md mt-1 focus-within:ring-2 focus-within:ring-amber-400">
                {/* Country Code */}
                <div className="relative flex items-center bg-gray-50 px-3 border-r border-gray-300">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="appearance-none bg-transparent pr-6 py-2 text-sm focus:outline-none"
                  >
                    <option value="+234">+234</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                  </select>

                  <ChevronDown className="w-4 h-4 absolute right-1 text-gray-500 pointer-events-none" />
                </div>

                {/* Flag */}
                <div className="pl-2">
                  <ReactCountryFlag
                    countryCode={
                      countryCode === "+234"
                        ? "NG"
                        : countryCode === "+1"
                          ? "US"
                          : "GB"
                    }
                    svg
                    style={{ width: "1.2em", height: "1.2em" }}
                  />
                </div>

                {/* Phone Input */}
                <input
                  type="tel"
                  name="phone"
                  maxLength={24}
                  aria-label="Phone"
                  placeholder="801 234 5678"
                  className="w-full px-3 py-2 border-0 focus:outline-none"
                />
              </div>
            </div>

            {/* Email */}
            <div className="flex flex-col my-5">
              <label className="text-sm font-medium">Email</label>

              <div className="relative mt-1">
                <User
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={18}
                />
                <input
                  type="email"
                  value={user?.email ?? ""}
                  readOnly
                  aria-label="Email"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-400 outline-none"
                />
              </div>
            </div>

            {/* Message */}
            <div className="mt-4">
              <label className="text-sm font-medium">Your Message</label>

              <div className="relative mt-1">
                <textarea
                  required
                  aria-label="Message"
                  rows={7}
                  maxLength={maxLength}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-amber-400 outline-none"
                  placeholder={`I am interested in this ${car.brand}...`}
                />

                <div className="absolute bottom-2 right-3 text-xs text-gray-500">
                  {notes.length}/{maxLength}
                </div>
              </div>
            </div>

            {/* Privacy */}
            <p className="flex items-center gap-2 text-sm bg-amber-50 p-4 rounded-md mt-4">
              <Lock size={18} className="text-amber-500" />
              Your data is shared only for this inquiry
            </p>

            {/* Submit */}
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={busy || !notes.trim()}
              fullWidth
              className="mt-4"
            >
              <SendIcon size={18} />
              Send Message
            </Button>

            <p className="text-xs text-center mt-4 text-gray-600 flex flex-wrap justify-center gap-1">
              <ShieldCheck className="w-4 h-4" />
              Your contact details will be shared with this dealer.
            </p>
          </form>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="w-full lg:flex-1 space-y-4">
          {/* Dealer Info */}
          <div className="border border-gray-200 rounded-2xl px-6 py-4">
            <h3 className="text-xl font-semibold mb-3 font-heading">
              <User2Icon
                className="text-amber-500 inline-block mr-2"
                size={20}
              />
              Dealer Information
            </h3>

            <h2 className="text-lg font-semibold font-heading">
              {car.dealer?.name}
            </h2>

            <span className="inline-block mt-2 bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full">
              {car.dealer?.verified ? "Verified Dealer" : "Dealer"}
            </span>

            <p className="mt-4 flex items-center gap-2 text-sm">
              <MapPin className="size-4 text-amber-500" />
              {car.location}
            </p>
            <p className="mt-3 text-sm text-gray-600">
              Your message goes to this listing’s dealer. They can reply using
              your account email or the phone number you provide.
            </p>
          </div>

          {/* WHY VERIFIED (RESTORED) */}
          <div className="px-4 py-6 border border-gray-200 rounded-2xl">
            <p className="flex items-center gap-2 font-semibold mb-3">
              <Shield className="w-4 h-4 text-amber-500" />
              Why buy from verified dealers?
            </p>

            <div className="space-y-2 text-sm text-gray-700">
              <p className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-500" />
                Trusted and verified sellers
              </p>

              <p className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-500" />
                Quality inspected vehicles
              </p>

              <p className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-500" />
                Secure transactions
              </p>

              <p className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-500" />
                Dedicated support
              </p>
            </div>
          </div>

          {/* HELP */}
          <div className="px-4 py-6 border border-gray-200 rounded-2xl">
            <div className="flex items-center gap-3">
              <Headset className="text-amber-500" size={36} />
              <div>
                <h2 className="font-semibold">Need Help?</h2>
                <p className="text-sm text-gray-700">Support team is here</p>
              </div>
            </div>

            <Button
              onClick={() => navigate("/contact-us")}
              variant="outline"
              fullWidth
              className="mt-4"
            >
              Contact Support
            </Button>
          </div>
        </div>
      </div>

      {/* BOTTOM FEATURES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 border border-gray-200 rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <ShieldCheck size={40} className="text-amber-400" />
          <div>
            <h2 className="font-semibold">Safe & Secure</h2>
            <p className="text-sm text-gray-600">Protected data</p>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <MessageSquareMore size={40} className="text-amber-400" />
          <div>
            <h2 className="font-semibold">Fast Response</h2>
            <p className="text-sm text-gray-600">Quick replies</p>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <BadgeDollarSign size={40} className="text-amber-400" />
          <div>
            <h2 className="font-semibold">Best Price</h2>
            <p className="text-sm text-gray-600">Great deals</p>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <Car size={40} className="text-amber-400" />
          <div>
            <h2 className="font-semibold">Quality Cars</h2>
            <p className="text-sm text-gray-600">Wide selection</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactDealer;
