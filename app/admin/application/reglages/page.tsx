import { notFound } from "next/navigation";
import { SettingsForm } from "@/components/settings-form";
import { AppVersionForm } from "@/components/backoffice/app-version-form";
import { getAdminSettings } from "../../actions";
import { getAppVersion } from "../actions";

export default async function AppSettings() {
  const [settings, version] = await Promise.all([getAdminSettings(), getAppVersion()]);
  const section = settings?.schema.find((s) => s.id === "mobile_app");
  if (!settings || !section) notFound();
  const updated = settings.updated.find((u) => u.section === section.id);
  return (
    <div className="space-y-6">
      {version ? <AppVersionForm initial={version} /> : null}
      <SettingsForm key={section.id} section={section} initial={settings.values[section.id] ?? {}} updatedAt={updated?.updatedAt ?? null} />
    </div>
  );
}
