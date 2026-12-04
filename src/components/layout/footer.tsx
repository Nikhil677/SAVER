import Link from "next/link";
import { SaverLogo } from "@/components/layout/logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-1">
            <SaverLogo />
            <p className="text-sm text-muted-foreground">
              Connecting homeowners, builders, and contractors to reuse surplus
              construction materials locally.
            </p>
            <p className="text-xs font-semibold text-primary">
              Don&apos;t Waste It. Reuse It. Save Money.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-foreground">
              Marketplace
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/marketplace" className="hover:text-primary">
                  Explore Materials
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-primary">
                  Sell Surplus Materials
                </Link>
              </li>
              <li>
                <Link href="/#categories" className="hover:text-primary">
                  Browse Categories
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-primary">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-foreground">
              Company
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/about" className="hover:text-primary">
                  About SAVER
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-primary">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-primary">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-foreground">
              Community
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a
                  href="https://github.com/Nikhil677/SAVER"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-primary"
                >
                  GitHub Repository
                </a>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-primary">
                  Seller Dashboard
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-primary">
                  Saved Wishlist
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} SAVER – Construction Surplus
            Marketplace. All rights reserved.
          </p>
          <p>Built for sustainable material reuse and local affordability.</p>
        </div>
      </div>
    </footer>
  );
}
