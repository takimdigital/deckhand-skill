/* Veil · hero section 5 — tailark-oss/veil-hero-section-5 (MIT) · source: https://github.com/tailark/blocks/blob/main/registry/bases/radix/veil/blocks/hero-section/five.tsx · staged by deckhand try-on */
import Image from 'next/image'

export default function HeroSection() {
    return (
        <>
            
            <div className="overflow-hidden">
                <section className="bg-background">
                    <div className="relative pb-32 pt-16">
                        <div className="relative z-10 mx-auto w-full max-w-5xl px-6">
                            <div className="mask-radial-from-35% aspect-3/2 mask-radial-to-75% pointer-events-none relative mx-auto max-w-xl opacity-75 mix-blend-darken">
                                <div className="bg-background absolute inset-0 mix-blend-overlay"></div>
                                <Image unoptimized
                                    src="/deckhand-placeholder.svg"
                                    alt="watch in dark"
                                    className="not-dark:invert dark:mix-blend-lighten"
                                    width={1340}
                                    height={560}
                                />
                            </div>
                            <div className="mx-auto mt-6 max-w-md text-center">
                                <h1 className="text-balance font-serif text-4xl font-medium sm:text-5xl">Ship faster. Integrate smarter.</h1>
                                <p className="text-muted-foreground mt-4 text-balance">Veil is your all-in-one engine for adding seamless integrations to your app.</p>

                                
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </>
    )
}
