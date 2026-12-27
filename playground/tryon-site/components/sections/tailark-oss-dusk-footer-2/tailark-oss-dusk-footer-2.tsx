/* Dusk · footer 2 — tailark-oss/dusk-footer-2 (MIT) · source: https://github.com/tailark/blocks/blob/main/registry/bases/radix/dusk/blocks/footer/two.tsx · staged by deckhand try-on */
import Link from 'next/link'
import { LogoIcon } from './logo'

const footerLinks = [{ name: "Maison Levain", links: [{ href: "/menu", label: "Carte" }, { href: "/contact", label: "Contact" }, { href: "/legal", label: "Mentions légales" }, { href: "mailto:bonjour@maisonlevain.fr", label: "bonjour@maisonlevain.fr" }] }]

export default function Footer() {
    return (
        <footer>
            <div className="mx-auto max-w-7xl space-y-16 px-6 pb-6 pt-32">
                <div className="grid grid-cols-2 gap-x-3 gap-y-12 sm:grid-cols-4 lg:grid-cols-6">
                    <div className="col-span-full lg:col-span-3">
                        <Link
                            href="/"
                            aria-label="go home"
                        >
                            <LogoIcon uniColor />
                        </Link>
                    </div>

                    {(footerLinks).map((linksGroup, index) => (
                        <div key={index}>
                            <span className="text-foreground text-sm">{linksGroup.name}</span>
                            <ul className="mt-4 list-inside space-y-4">
                                {linksGroup.links.map((link, index) => (
                                    <li key={index}>
                                        <Link
                                            href={link.href}
                                            className="hover:text-primary text-muted-foreground text-sm duration-150"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
                <div className="mt-24 grid gap-x-3 gap-y-6 border-t pt-6 sm:grid-cols-2">
                    
                    <span className="text-muted-foreground block text-sm">© {new Date().getFullYear()} Maison Levain</span>
                </div>
            </div>
        </footer>
    )
}
