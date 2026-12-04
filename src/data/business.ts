import profile from "./business.json";
import logo from "../assets/marca/firma-horizontal.png";
import logoDark from "../assets/marca/firma-horizontal-oscura.png";
import mark from "../assets/marca/simbolo-solar.png";

const phone = profile.phonePrimary.trim();

if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) {
  throw new Error("El teléfono debe contener un número en formato internacional con código de país.");
}

// Formato legible para números de América del Norte (+1); el resto se muestra tal cual.
const nanp = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(phone);
const phoneDisplay = nanp ? `+1 (${nanp[1]}) ${nanp[2]}-${nanp[3]}` : phone;

export const business = {
  ...profile,
  phone,
  phoneDisplay,
  phoneHref: phone ? `tel:${phone}` : undefined,
  logo,
  logoDark,
  mark,
};

export const navigation = [
  { href: "/", label: "Inicio" },
  { href: "/servicios/", label: "Servicios" },
  { href: "/galeria/", label: "Galería" },
  { href: "/blog/", label: "Blog" },
  { href: "/contacto/", label: "Contacto" },
];
