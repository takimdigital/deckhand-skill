/* Veil · features 1 — tailark-oss/veil-features-1 (MIT) · source: https://github.com/tailark/blocks/blob/main/registry/bases/radix/veil/blocks/features/one.tsx · staged by deckhand try-on */
import { Card } from './card'
import { Shield } from 'lucide-react'

export default function Features() {
    return (
        <section className="bg-background @container py-24">
            <div className="mx-auto max-w-2xl px-6">
                <div>
                    <h2 className="text-balance font-serif text-4xl font-medium">Powerful Features for Modern Teams</h2>
                    <p className="text-muted-foreground mt-4 text-balance">Everything you need to build, connect, and scale your integrations effortlessly.</p>
                </div>
                <div className="@xl:grid-cols-2 mt-12 grid gap-3 *:p-6">
                    <Card
                        variant="outline"
                        className="row-span-2 grid grid-rows-subgrid"
                    >
                        <div className="space-y-2">
                            <h3 className="text-foreground font-medium">Seamless Integrations</h3>
                            <p className="text-muted-foreground text-sm">Connect your favorite tools and services with just a few clicks.</p>
                        </div>
                        
                    </Card>
                    <Card
                        variant="outline"
                        className="row-span-2 grid grid-rows-subgrid overflow-hidden"
                    >
                        <div className="space-y-2">
                            <h3 className="text-foreground font-medium">Real-time Sync</h3>
                            <p className="text-muted-foreground text-sm">Keep your data synchronized across all platforms automatically.</p>
                        </div>
                        <div
                            aria-hidden
                            className="relative h-44 translate-y-6"
                        >
                            <div className="bg-foreground/15 absolute inset-0 mx-auto w-px" />
                            <div className="absolute -inset-x-16 top-6 aspect-square rounded-full border" />
                            <div className="border-primary mask-l-from-50% mask-l-to-90% mask-r-from-50% mask-r-to-50% absolute -inset-x-16 top-6 aspect-square rounded-full border" />
                            <div className="absolute -inset-x-8 top-24 aspect-square rounded-full border" />
                            <div className="mask-r-from-50% mask-r-to-90% mask-l-from-50% mask-l-to-50% absolute -inset-x-8 top-24 aspect-square rounded-full border border-lime-500" />
                        </div>
                    </Card>
                    <Card
                        variant="outline"
                        className="row-span-2 grid grid-rows-subgrid overflow-hidden"
                    >
                        <div className="space-y-2">
                            <h3 className="text-foreground font-medium">Developer First</h3>
                            <p className="text-muted-foreground mt-2 text-sm">Built with developers in mind, featuring comprehensive APIs and SDKs.</p>
                        </div>
                        <div
                            aria-hidden
                            className="*:bg-foreground/15 flex h-44 justify-between pb-6 pt-12 *:h-full *:w-px"
                        >
                            <div />
                            <div />
                            <div />
                            <div />
                            <div className="bg-primary!" />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div className="bg-primary!" />
                            <div />
                            <div />
                            <div />
                            <div className="bg-primary!" />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div className="bg-primary!" />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div className="bg-primary!" />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div className="bg-primary!" />
                        </div>
                    </Card>
                    <Card
                        variant="outline"
                        className="row-span-2 grid grid-rows-subgrid"
                    >
                        <div className="space-y-2">
                            <h3 className="font-medium">Enterprise Ready</h3>
                            <p className="text-muted-foreground text-sm">Scale confidently with enterprise-grade security and reliability.</p>
                        </div>

                        <div className="pointer-events-none relative -ml-7 flex size-44 items-center justify-center pt-5">
                            <Shield className="absolute inset-0 top-2.5 size-full stroke-[0.1px] opacity-15" />
                            <Shield className="size-32 stroke-[0.1px]" />
                        </div>
                    </Card>
                </div>
            </div>
        </section>
    )
}
