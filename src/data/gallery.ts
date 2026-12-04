import montajeConVistaAlVolcan from "../assets/galeria/montaje-con-vista-al-volcan.jpeg";
import estructuraEnAzotea from "../assets/galeria/estructura-en-azotea.jpeg";
import perforacionEnAzotea from "../assets/galeria/perforacion-en-azotea.jpeg";
import tecnicoEnPretil from "../assets/galeria/tecnico-en-pretil.jpeg";
import equipoEnPretil from "../assets/galeria/equipo-en-pretil.jpeg";
import equipoEnAzotea from "../assets/galeria/equipo-en-azotea.jpeg";
import anclajeEnPretil from "../assets/galeria/anclaje-en-pretil.jpeg";
import revisionBajoRejilla from "../assets/galeria/revision-bajo-rejilla.jpeg";
import cubiertaComercial from "../assets/galeria/cubierta-comercial.jpeg";
import revisionDeCubierta from "../assets/galeria/revision-de-cubierta.jpeg";
import trabajoEnTecho from "../assets/galeria/trabajo-en-techo.jpeg";
import cubiertaVistaLateral from "../assets/galeria/cubierta-vista-lateral.jpeg";
import tecnicosEnCubierta from "../assets/galeria/tecnicos-en-cubierta.jpeg";
import equipoYUnidad from "../assets/galeria/equipo-y-unidad.jpeg";
import equipoFrenteAInstalacion from "../assets/galeria/equipo-frente-a-instalacion.jpeg";
import vehiculoDeServicio from "../assets/galeria/vehiculo-de-servicio.jpeg";
export { default as heroPhoto } from "../assets/portada/cubierta-comercial.jpeg";

type Photo = { image: ImageMetadata; alt: string; home?: boolean };

/** Orden de la página Galería. `home: true` las muestra también en el carrusel de inicio. */
export const gallery: Photo[] = [
  { image: montajeConVistaAlVolcan, alt: "Técnicos de Sunlight en un pretil con el volcán al fondo", home: true },
  { image: estructuraEnAzotea, alt: "Equipo de Sunlight en una azotea", home: true },
  { image: perforacionEnAzotea, alt: "Técnico de Sunlight en una azotea", home: true },
  { image: cubiertaComercial, alt: "Cubierta comercial vista desde arriba", home: true },
  { image: tecnicoEnPretil, alt: "Técnico de Sunlight en un pretil", home: true },
  { image: tecnicosEnCubierta, alt: "Equipo técnico en una cubierta", home: true },
  { image: equipoEnPretil, alt: "Técnicos de Sunlight en un pretil", home: true },
  { image: equipoYUnidad, alt: "Equipo de Sunlight junto a la unidad de servicio", home: true },
  { image: revisionDeCubierta, alt: "Equipo técnico en una cubierta" },
  { image: anclajeEnPretil, alt: "Técnico de Sunlight en un pretil sobre la ciudad" },
  { image: trabajoEnTecho, alt: "Técnicos de Sunlight en una cubierta" },
  { image: equipoEnAzotea, alt: "Equipo de Sunlight en una azotea" },
  { image: cubiertaVistaLateral, alt: "Vista lateral de una cubierta" },
  { image: revisionBajoRejilla, alt: "Técnico de Sunlight junto a una unidad de climatización" },
  { image: equipoFrenteAInstalacion, alt: "Equipo de Sunlight frente a una instalación" },
  { image: vehiculoDeServicio, alt: "Equipo de Sunlight y vehículo de servicio" },
];

export const homeGallery = gallery.filter((photo) => photo.home);
