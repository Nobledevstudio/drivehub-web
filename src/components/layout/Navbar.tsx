import { updateUser, useSessionToken, useSessionUser, type SessionUser } from "../../services/authServices";
import { api } from "../../services/api";
import AccountMenu from "./AccountMenu";
import { Link } from "react-router-dom"
import { assets } from '../../assets/asset.ts';
import { MenuIcon, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonClasses } from "../ui/buttonStyles";
interface NavItem {
    name: string,
    path: string
}

const navItems: NavItem[] = [
    { name: 'Home', path: '/' },
    { name: 'Listings', path: '/listings' },
    //{ name: 'Sell Car', path: '/sell' },
    //{ name: 'Swap Car', path: '/sell' },
    { name: 'About Us', path: '/about-us' },
    { name: 'Contact Us', path: '/contact-us' },
]

const Navbar: React.FC = () => {

    const token = useSessionToken()
    const user = useSessionUser()
    const [openMenu, setOpenMenu] = useState(false)

    useEffect(() => {
        if (!token) return;
        const controller = new AbortController();
        api.get<{ user: SessionUser }>("/auth/me", {
            signal: controller.signal,
            headers: { Authorization: `Bearer ${token}` },
            timeout: 12000,
        }).then(({ data }) => {
            if (!controller.signal.aborted && data.user?.id) updateUser(token, data.user);
        }).catch(() => {
            // Retain the cached photo while offline. The API interceptor handles expired sessions.
        });
        return () => controller.abort();
    }, [token]);

    return (
        <nav className="w-full bg-white shadow-sm">

            {/* Desktop View */}
            <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                <Link to='/'><img className="w-28" src={assets.logo} alt="" /></Link>
                <div className="hidden md:flex items-center gap-10 font-sans">
                    {navItems.map((item) => (
                        <Link to={item.path} key={item.path}>
                            {item.name}
                        </Link>
                    ))}
                </div>
                <div className="flex items-center gap-3">
                    {user ? <AccountMenu user={user} /> : (
                    <div className="hidden md:flex items-center gap-3">
                    <Link to="/login"
                        className={buttonClasses({ size: "sm", pill: true, className: "px-5" })}>
                        Login
                    </Link>

                    <span className="text-gray-400">|</span>

                    <Link to="/sign-up"
                        className={buttonClasses({ variant: "outline", size: "sm", pill: true, className: "px-5" })}>
                        Sign Up
                    </Link>
                    </div>)}
                <button
                    type="button"
                    aria-label="Open menu"
                    aria-expanded={openMenu}
                    onClick={() => setOpenMenu(true)}
                    className="bg-brand text-on-brand hover:bg-brand-hover p-2 rounded-full flex items-center justify-center md:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2">
                    <MenuIcon className="w-6 h-6" />
                </button>
                </div>
            </div>
            {/* Mobile Menu (hidden for now) */}
            <div inert={!openMenu} className={`md:hidden fixed top-0 right-0 h-full w-64 bg-white shadow-lg p-6 transform transition-transform duration-300 ease-in-out z-10 ${openMenu ? 'translate-x-0' : 'translate-x-full'}`}>

                <div className="flex justify-end">
                    <button
                        type="button"
                        aria-label="Close menu"
                        onClick={() => setOpenMenu(false)}
                        className="rounded-full p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
                        <X className="w-6 h-6 text-black" />
                    </button>
                </div>

                <div onClick={()=>setOpenMenu(false)} className="flex flex-col gap-6 mt-10 font-sans">

                    {navItems.map((item) => (
                        <Link  key={item.path} to={item.path} className="text-lg font-medium">
                            {item.name}
                        </Link>
                    ))}

                    {!user && <div className="mt-6 flex flex-col gap-3">
                        <Link to="/login"
                            className={buttonClasses({ size: "sm", pill: true, fullWidth: true })}
                        >
                            Login
                        </Link>
                        <Link
                            to="/sign-up"
                            className={buttonClasses({ variant: "outline", size: "sm", pill: true, fullWidth: true })}
                        >
                            Sign Up
                        </Link>
                    </div>}

                </div>
            </div>

        </nav>
    )
}

export default Navbar
