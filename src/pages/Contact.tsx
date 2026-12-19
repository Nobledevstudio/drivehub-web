import { useState, type FormEvent } from "react";
import { ArrowUpRight, ChevronDown, Copy, Handshake, Headset, Store } from "lucide-react";
import { assets } from "../assets/asset";
import Button from "../components/ui/Button";

const teams = [
  { name: "Customer support", icon: Headset, email: "support@drivehub.com", phone: "+234 906 654 5625" },
  { name: "Dealer support", icon: Store, email: "dealers@drivehub.com", phone: "+234 901 124 6467" },
  { name: "Partnerships & others", icon: Handshake, email: "partnerships@drivehub.com", phone: "+234 905 437 8654" },
];

const questions = [
  ["How do I list a car?", "Create a dealer account, then open My Vehicles in your dashboard. Add your vehicle details, photos and pricing, and submit your listing for review."],
  ["How do I check my dealer verification?", "Sign in to your dealer account and check your profile. If you need help with verification, contact dealer support using your registered email."],
  ["How do I arrange an inspection?", "Open a car for sale and select Request inspection. You can follow the request in your dashboard under Vehicle Requests."],
  ["Can I finance a purchase?", "Ask the dealer about payment options for the specific vehicle before agreeing to a price."],
];

const field = "mt-2 block w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base font-normal outline-none focus:border-brand focus:ring-2 focus:ring-amber-200";

export default function Contact() {
  const [feedback, setFeedback] = useState("");
  const [length, setLength] = useState(0);

  async function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const recipient = read("team");
    const subject = read("subject");
    const body = read("message") + "\r\n\r\n" + read("name") + "\r\n" + read("email");
    if (!read("name") || !subject || !read("message")) {
      setFeedback("Please fill in your name, subject and message.");
      return;
    }
    if ((event.nativeEvent as SubmitEvent).submitter?.id === "copy-draft") {
      try {
        await navigator.clipboard.writeText("To: " + recipient + "\nSubject: " + subject + "\n\n" + body);
        setFeedback("Draft copied. Paste it into your email app to send.");
      } catch {
        setFeedback("Copying is unavailable. Copy your message manually and email " + recipient + ".");
      }
      return;
    }
    setFeedback("If your email app didn’t open, copy the draft and email " + recipient + ".");
    window.location.href = "mailto:" + recipient + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  return (
    <>
      <section className="bg-linear-to-b from-white to-gray-50">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-9 sm:py-12 lg:grid-cols-2 lg:gap-14 xl:gap-20">
          <div>
            <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-brand-text before:h-0.5 before:w-8 before:bg-brand">Contact DriveHub</p>
            <h1 className="mt-4 font-heading text-3xl min-[390px]:text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-5xl xl:text-6xl">How can we help<span className="text-brand">?</span></h1>
            <p className="mt-3 max-w-lg leading-7 text-gray-600">Call or email our team for help with a booking, a vehicle listing or a partnership.</p>
            <div className="relative isolate mt-5 flex h-40 items-end justify-center overflow-hidden sm:h-52">
              <div aria-hidden="true" className="absolute inset-x-0 bottom-4 -z-10 h-4/5 overflow-hidden rounded-2xl bg-linear-to-r from-amber-300 via-white to-brand">
                <div className="absolute -top-20 right-6 h-96 w-8 skew-x-[-28deg] bg-white/30" />
                <div className="absolute -top-20 right-20 h-96 w-3 skew-x-[-28deg] bg-white/30" />
              </div>
              <img src={assets.car_1} alt="Silver Toyota Corolla" width={607} height={350} fetchPriority="high" className="h-full w-auto max-w-full object-contain [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)] mix-blend-multiply" />
            </div>
            <div className="mt-3 divide-y divide-gray-200">
              {teams.map(({ name, icon: Icon, email, phone }) => (
                <div key={email} className="flex items-center gap-4 py-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-amber-100 bg-amber-50 text-brand-text"><Icon aria-hidden size={23} /></span>
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-bold">{name}</h2>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm leading-6 text-gray-600">
                      <a className="break-all hover:underline" href={"mailto:" + email}>{email}</a>
                      <a className="hover:underline" href={"tel:" + phone.replaceAll(" ", "")}>{phone}</a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={prepareEmail} onChange={() => setFeedback("")} className="min-w-0 space-y-5 rounded-2xl border border-gray-200 bg-white p-5 text-sm font-medium shadow-lg shadow-gray-200/50 sm:p-8">
            <div>
              <h2 className="font-heading text-2xl font-bold">Write to us</h2>
              <p className="mt-1 font-normal text-gray-600">We usually reply within 24 hours.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="min-w-0">Your name<input name="name" autoComplete="name" required maxLength={80} className={field} /></label>
              <label className="min-w-0">Email address<input type="email" name="email" autoComplete="email" required maxLength={254} className={field} /></label>
            </div>
            <label className="block">Send to
              <select name="team" className={field}>
                {teams.map(team => <option key={team.email} value={team.email}>{team.name}</option>)}
              </select>
            </label>
            <label className="block">Subject<input name="subject" required maxLength={120} className={field} /></label>
            <label className="block">Message
              <span className="float-right font-normal text-gray-500">{length}/1000</span>
              <textarea name="message" rows={4} required maxLength={1000} onChange={e => setLength(e.target.value.length)} className={field} />
            </label>
            <p className="font-normal text-gray-600">Review and send the draft in your email app.</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button type="submit">Open email app <ArrowUpRight size={18} aria-hidden /></Button>
              <Button type="submit" id="copy-draft" variant="neutral"><Copy size={16} aria-hidden /> Copy draft</Button>
            </div>
            <p role="status" className="wrap-anywhere text-gray-700 empty:hidden">{feedback}</p>
          </form>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:py-20">
        <h2 className="mb-6 font-heading text-3xl font-bold tracking-tight">Frequently asked questions</h2>
        {questions.map(([question, answer]) => (
          <details key={question} className="group border-b border-gray-200">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold">
              {question}<ChevronDown aria-hidden className="shrink-0 text-brand-text transition-transform group-open:rotate-180" size={20} />
            </summary>
            <p className="pb-5 leading-7 text-gray-600">{answer}</p>
          </details>
        ))}
      </section>
    </>
  );
}
