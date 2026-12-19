import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, Menu, Search } from "lucide-react";
import UserAvatar from "../ui/UserAvatar";
import Button from "../ui/Button";
import { useSessionUser, type SessionUser } from "../../services/authServices";
import { api } from "../../services/api";
import { adminMenu, customerMenu, dealerMenu } from "./menu";

interface NavbarProps {
  userSearch: { search: string; setSearch: (value: string) => void };
  onMenuClick: () => void;
}

type Item = { id: string; title: string; detail: string; updatedAt: string; to: string };
const menus = { admin: adminMenu, customer: customerMenu, dealer: dealerMenu };
const version = (item: Item) => item.id + ":" + item.updatedAt + ":" + item.detail;

function useActivity(query: string, enabled: boolean, refresh: number, feed = false) {
  const [result, setResult] = useState<{query:string; rows:Item[]; error:boolean}>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    async function load() {
      try {
        const {data} = await api.get("/dashboard/activity", {params: query ? {q:query} : {}, signal:controller.signal});
        if (!Array.isArray(data.data)) throw Error();
        if (!controller.signal.aborted) setResult({query, rows:data.data, error:false});
      } catch {
        if (!controller.signal.aborted) setResult({query, rows:[], error:true});
      }
    }
    const timer = window.setTimeout(load, feed ? 0 : 300);
    const interval = feed ? window.setInterval(() => { if (!document.hidden) void load(); }, 60000) : undefined;
    return () => { controller.abort(); clearTimeout(timer); clearInterval(interval); };
  }, [enabled, query, refresh, feed]);
  return enabled && result?.query === query ? result : undefined;
}

function Header({user, userSearch, onMenuClick}: NavbarProps & {user:SessionUser}) {
  const [panel,setPanel] = useState<"search"|"alerts"|null>(null);
  const [retry,setRetry] = useState(0);
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const storage = "drivehub:read:" + user.role + ":" + user.id;
  const [read,setRead] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const alerts = panel === "alerts";
  const query = userSearch.search.trim().toLowerCase();
  const feed = useActivity("", true, retry, true);
  const results = useActivity(query, panel === "search" && query.length >= 2, retry);
  const active = alerts ? feed : results;
  const unread = feed?.rows.filter(item => !read.includes(version(item))).length ?? 0;
  const pages = menus[user.role].filter(page => page.name.toLowerCase().includes(query));
  function mark(items: Item[]) {
    const next = [...new Set([...items.map(version), ...read])].slice(0,150);
    setRead(next);
    try { localStorage.setItem(storage, JSON.stringify(next)); } catch { /* session only */ }
  }
  useEffect(() => {
    const outside = (e: Event) => { if (!root.current?.contains(e.target as Node)) setPanel(null); };
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    return () => {
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
    };
  }, []);
  const close = () => {setPanel(null); userSearch.setSearch("");};
  const link = "block rounded-lg px-3 py-2.5 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-500";
  return <header ref={root} className="relative z-30 flex h-18 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-3 sm:px-4 lg:px-6"
    onKeyDown={e => {
      if (e.key === "Escape" && panel) {
        (alerts ? bell : input).current?.focus();
        setPanel(null);
      }
    }}>
    <button type="button" onClick={() => {setPanel(null);onMenuClick();}} className="rounded-lg p-2 hover:bg-gray-100 lg:hidden" aria-label="Toggle sidebar"><Menu size={20}/></button>
    <div className="relative mr-auto min-w-0 flex-1 max-w-96">
      <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
      <input ref={input} type="search" aria-label="Search dashboard" placeholder="Search dashboard…" maxLength={80}
        value={userSearch.search} onChange={e=>{userSearch.setSearch(e.target.value);setPanel("search");}}
        onFocus={()=>setPanel("search")} onClick={()=>setPanel("search")}
        onKeyDown={e=>{
          const first = root.current?.querySelector<HTMLAnchorElement>("#dashboard-panel a");
          if (e.key === "ArrowDown" && first) {
            e.preventDefault();
            first.focus();
          }
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            if (query && first) first.click();
            else setPanel(null);
          }
        }}
        className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-amber-100"/>
    </div>
    <button type="button" ref={bell} aria-label={"Notifications, "+unread+" unread"} aria-expanded={alerts}
      onClick={()=>{setPanel(alerts ? null : "alerts");if(!alerts)setRetry(x=>x+1);}}
      className="relative rounded-lg p-2.5 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-brand">
      <Bell size={20}/>
      {unread > 0 && <span className="absolute -right-1 -top-0.5 rounded-full bg-brand px-1.5 text-xs font-bold text-on-brand">{unread}</span>}
    </button>
    {panel && <section id="dashboard-panel" aria-label={alerts?"Notifications":"Search results"}
      className={"absolute top-16 inset-x-3 max-h-[min(70dvh,32rem)] overflow-y-auto overscroll-contain rounded-2xl border border-gray-200 bg-white p-2 text-sm shadow-xl sm:w-96 "+(alerts?"sm:left-auto sm:right-4":"sm:left-16 sm:right-auto lg:left-6")}>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <h2 className="font-heading text-lg font-bold">{alerts?"Notifications":"Search dashboard"}</h2>
        {alerts && !!unread && <Button size="sm" variant="neutral" onClick={()=>mark(feed?.rows ?? [])}>Mark all read</Button>}
      </div>
      {!alerts && pages.map(({path,name,icon:Icon})=><Link key={path} to={path} onClick={close} className={link}>
        <Icon size={16} className="mr-3 inline text-brand-text"/>{name}
      </Link>)}
      <div role="status" className="px-3 text-gray-600">
        {!alerts && query.length<2 ? "Type at least two characters to find records." :
          !active ? "Loading…" : active.error ? <>Couldn’t load updates. <Button size="sm" variant="neutral" onClick={()=>setRetry(x=>x+1)}>Retry</Button></> :
          !active.rows.length ? alerts ? "No updates yet." : !pages.length && "No matching records." : null}
      </div>
      {active?.rows.map(item=><Link key={item.id} to={item.to} state={{activityKey:location.key+item.id}}
        onClick={()=>{if(alerts)mark([item]);close();}} className={link+" border-t border-gray-100"}>
        <div className="flex items-center gap-2">
          {alerts && !read.includes(version(item)) && <span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-brand"/>}
          <strong className="truncate">{item.title}</strong>
          <span className="ml-auto text-xs text-gray-500">#{item.id.slice(-6)}</span>
        </div>
        <p className="mt-1 capitalize text-gray-700">{item.detail}</p>
        {alerts && <time className="text-xs text-gray-500">{new Date(item.updatedAt).toLocaleString()}</time>}
      </Link>)}
    </section>}
    <UserAvatar user={user}/>
    <div className="hidden sm:block">
      <p className="max-w-36 truncate text-sm font-semibold">{user.name}</p>
      <p className="text-sm capitalize text-gray-500">{user.role}</p>
    </div>
  </header>;
}

export default function Navbar(props:NavbarProps) {
  const user = useSessionUser();
  return user && <Header key={user.id} {...props} user={user}/>;
}
