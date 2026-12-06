import { getSiteSettings } from "@/lib/settings";
import { supportContact } from "@/lib/support";
import { SiteIcon } from "@/components/site-icon";

/** Bloc « Contacter le support » : WhatsApp, téléphone, e-mail (Réglages → Pages légales → Support). */
export async function HelpContact() {
  const { legal } = await getSiteSettings();
  const s = supportContact(legal);
  return (
    <section id="contact" className="scroll-mt-24 rounded-3xl bg-gradient-to-br from-brand-800 to-brand-900 p-6 text-white shadow-card sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-extrabold">Un souci ? Contactez le support Moboo</h2>
          <p className="mt-1 text-white/80">Vous n’avez pas trouvé votre réponse, ou quelque chose ne fonctionne pas ? Écrivez-nous ou appelez-nous : notre équipe vous répond du lundi au samedi. Donnez-nous le plus de détails possible (numéro du compte, lien de l’annonce, référence de réservation).</p>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex flex-wrap gap-x-2"><dt className="text-white/70">Téléphone et WhatsApp :</dt><dd><a href={s.telHref} className="font-bold hover:underline">{s.phone}</a></dd></div>
            <div className="flex flex-wrap gap-x-2"><dt className="text-white/70">E-mail :</dt><dd><a href={s.mailHref} className="font-bold hover:underline">{s.email}</a></dd></div>
          </dl>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
          <a href={s.whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-bold text-white hover:brightness-95"><SiteIcon value="💬" size={16} />Écrire sur WhatsApp</a>
          <a href={s.telHref} className="inline-flex items-center justify-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm font-bold ring-1 ring-white/30 hover:bg-white/20"><SiteIcon value="📞" size={16} />Appeler</a>
          <a href={s.mailHref} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-brand-900 hover:bg-brand-50">Écrire un e-mail</a>
        </div>
      </div>
    </section>
  );
}
