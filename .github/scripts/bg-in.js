// The Bulgarian preposition before a place name: "в София", "във Варна", "на Алеко, Витоша".
// Aleko takes "на" because that is how people say and search it ("времето на Алеко", "хижа Алеко"); so do the Rila Lakes ("на Рилските езера").
const NA = /^(Алеко(,|$)|Рилските езера|Тенерифе|Гран Канария|Фуертевентура|връх |хижа |заслон )|връх$/i;
module.exports = name => (NA.test(name) ? 'на ' : /^[ВФвф]/.test(name) ? 'във ' : 'в ') + name;
