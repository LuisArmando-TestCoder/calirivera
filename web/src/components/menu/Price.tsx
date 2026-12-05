import { EditableText } from "@/components/cms/editable";

/**
 * El precio de un plato. Va sin signo de moneda (la moneda se dice una vez, al principio de la carta), pero quien
 * escucha la página con un lector de pantalla la oye igual.
 */
export function Price({ path, value }: { path: string; value: string }) {
  return (
    <>
      <EditableText path={path} value={value} />
      <span className="visually-hidden"> colones</span>
    </>
  );
}
