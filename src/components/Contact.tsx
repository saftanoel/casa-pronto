import { useState, useEffect, useRef } from "react";
import { Phone, Mail, MapPin, Clock, Send, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Numele este obligatoriu"),
  phone: z.string().trim().min(7, "Telefon prea scurt"),
  email: z.string()
    .trim()
    .email("Adresă de email invalidă")
    .refine((val) => {
      const invalidDomains = ["gmai.com", "gmal.com", "yaho.com", "yaho.ro", "hotmai.com"];
      const domain = val.split('@')[1]?.toLowerCase();
      return !invalidDomains.includes(domain);
    }, {
      message: "Ai scris greșit domeniul mail-ului..."
    }),
  subject: z.string().min(1, "Subiect obligatoriu"),
  message: z.string().min(10, "Mesaj prea scurt"),
});

type ContactFormData = z.infer<typeof contactSchema>;

const MAPS_LOCATION_URL = "https://maps.app.goo.gl/Pru4jRSr1Ber7KLy6";
// Exact Google Maps place identifier for Pronto Casa Real, Calea Moților 59C.
const MAPS_EMBED_URL = "https://www.google.com/maps?output=embed&q=place_id%3AChIJV-MZ2NanTkcR8acdJaG006o";

const contactInfo = [
  { icon: Phone, label: "Telefon", value: "0740 197 476", href: "tel:0740197476" },
  { icon: Mail, label: "Email", value: "casa_pronto@yahoo.com", href: "mailto:casa_pronto@yahoo.com" },
  { icon: MapPin, label: "Adresă", value: "Calea Moților 59C, Alba Iulia", href: MAPS_LOCATION_URL, external: true },
  { icon: Clock, label: "Program", value: "Luni - Vineri: 9:00 - 18:00", href: "#" },
];

const Contact = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const [isMapVisible, setIsMapVisible] = useState(false);

  useEffect(() => {
    const mapElement = mapRef.current;
    if (!mapElement || typeof IntersectionObserver === "undefined") {
      // Older browsers get the lazy iframe directly; loading="lazy" still defers network work.
      setIsMapVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsMapVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(mapElement);
    return () => observer.disconnect();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    
    const WP_API_URL = "https://casapronto.ro/wp-json/casa-pronto/v1/contact";

    try {
      const res = await fetch(WP_API_URL, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        throw new Error("Serverul WordPress a raportat o eroare.");
      }

      toast.success("Mesajul a fost trimis cu succes! Te vom contacta în cel mai scurt timp.");
      reset(); 
    } catch (error) {
      console.error("Eroare la trimitere formular:", error);
      toast.error("A apărut o eroare. Te rugăm să încerci din nou sau să ne suni direct.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-20 md:py-28">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
          {/* Left side - Info */}
          <div>
            <span className="text-primary font-medium text-sm">Contact</span>
            <h2 className="font-serif text-3xl md:text-4xl font-bold mt-2 mb-6">
              Să Păstrăm Legătura
            </h2>
            <p className="text-muted-foreground mb-10">
              Suntem aici pentru a răspunde la toate întrebările dumneavoastră. 
              Contactați-ne pentru o consultație gratuită sau trimiteți-ne un mesaj 
              și vă vom răspunde în cel mai scurt timp.
            </p>

            {/* Contact info cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {contactInfo.map((item) => {
                const classes = "flex items-start gap-4 p-5 rounded-xl bg-muted/50 hover:bg-muted transition-colors group";
                const content = (
                  <>
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors">
                      <item.icon className="h-5 w-5 text-primary group-hover:text-primary-foreground transition-colors" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{item.label}</p>
                      <p className="font-medium text-foreground">{item.value}</p>
                    </div>
                  </>
                );
                return item.href && item.href !== "#" ? (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className={classes}
                  >
                    {content}
                  </a>
                ) : (
                  <div key={item.label} className={classes}>{content}</div>
                );
              })}
            </div>

            {/* Lightweight map placeholder; Google Maps loads near the viewport. */}
            <div ref={mapRef} className="mt-8 overflow-hidden rounded-xl border border-border">
              <div className="relative h-64 bg-muted">
                {isMapVisible ? (
                  <iframe
                    src={MAPS_EMBED_URL}
                    title="Harta interactivă Casa Pronto - Calea Moților 59C, Alba Iulia"
                    className="absolute inset-0 h-full w-full border-0"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted px-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <MapPin className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Pronto Casa Real</p>
                      <p className="text-sm text-muted-foreground">Calea Moților 59C, 510134 Alba Iulia</p>
                      <p className="mt-1 text-xs text-muted-foreground">Harta interactivă se încarcă la apropierea de această secțiune.</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border bg-card px-4 py-3">
                <p className="min-w-0 text-sm text-muted-foreground">Calea Moților 59C, Alba Iulia</p>
                <a
                  href={MAPS_LOCATION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-shrink-0 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  Deschide în Google Maps
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Right side - Form */}
          <div className="bg-card rounded-2xl p-8 md:p-10 shadow-[var(--card-shadow)] border border-border">
            <h3 className="font-serif text-2xl font-semibold mb-2">
              Trimite-ne un Mesaj
            </h3>
            <p className="text-muted-foreground text-sm mb-8">
              Completează formularul și te vom contacta în cel mai scurt timp.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Nume Complet
                  </label>
                  <Input placeholder="Ion Popescu" className="h-12" {...register("name")} />
                  {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Telefon
                  </label>
                  <Input placeholder="0740 000 000" type="tel" className="h-12" {...register("phone")} />
                  {errors.phone && <p className="text-destructive text-xs mt-1">{errors.phone.message}</p>}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Email
                </label>
                <Input placeholder="email@exemplu.com" type="email" className="h-12" {...register("email")} />
                {errors.email && <p className="text-destructive text-xs mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Subiect
                </label>
                <Input placeholder="Sunt interesat de..." className="h-12" {...register("subject")} />
                {errors.subject && <p className="text-destructive text-xs mt-1">{errors.subject.message}</p>}
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Mesaj
                </label>
                <Textarea 
                  placeholder="Scrie mesajul tău aici..." 
                  className="min-h-[120px] resize-none"
                  {...register("message")}
                />
                {errors.message && <p className="text-destructive text-xs mt-1">{errors.message.message}</p>}
              </div>

              <Button className="w-full h-12 gap-2" size="lg" type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Se trimite...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Trimite Mesajul
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;