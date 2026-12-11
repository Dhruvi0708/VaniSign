export const islDictionaryHome = "https://islrtc.nic.in/isl-dictionary/";

interface VocabularyEntry {
  term: string;
  aliases: string[];
  meaning: string;
  source: {
    kind: "dictionary index" | "dictionary entry" | "learning video";
    headword: string;
    url: string;
  };
}

const dictionary = "https://divyangjan.depwd.gov.in/islrtc/";

function indexed(term: string, letter: string, meaning: string, aliases: string[] = [], headword = term): VocabularyEntry {
  return { term, meaning, aliases, source: { kind: "dictionary index", headword, url: `${dictionary}listpage.php?type=${letter}` } };
}

// Index records were checked for the named headword. An index URL opens the
// alphabetical list, while an entry or video URL opens the individual record.
export const islVocabulary: readonly VocabularyEntry[] = [
  indexed("Blood", "B", "The fluid that carries oxygen and nutrients around the body.", ["रक्त", "खून"]),
  indexed("Boiling point", "B", "The temperature at which a liquid boils at a given pressure.", ["क्वथनांक"]),
  indexed("Carbon dioxide", "C", "A gas that plants use along with water and light to make sugars.", ["CO2", "CO 2", "कार्बन डाइऑक्साइड"]),
  { term: "Biological cell", aliases: ["कोशिका"], meaning: "The basic unit that living things are made of.", source: {
    kind: "learning video", headword: "Cell", url: "https://www.youtube.com/watch?v=YRqCJCubdE4",
  } },
  { term: "Chlorophyll", aliases: ["पर्णहरित", "क्लोरोफिल"], meaning: "The green pigment that helps plants capture light for photosynthesis.", source: {
    kind: "learning video", headword: "Chlorophyll", url: "https://www.youtube.com/watch?v=Oqrmn9kYESk",
  } },
  indexed("Digestion", "D", "Breaking food down into substances the body can absorb and use.", ["पाचन"]),
  indexed("Digestive system", "D", "The organs that move food through the body and break it down.", ["human digestive system", "पाचन तंत्र"]),
  indexed("Evaporation", "E", "A change from liquid to vapour at the surface.", ["वाष्पीकरण"]),
  indexed("Food", "F", "What we eat to get energy and nutrients.", ["भोजन"]),
  indexed("Food chain", "F", "A sequence showing how energy passes between organisms when one eats another.", ["खाद्य श्रृंखला"]),
  indexed("Food pipe", "F", "The tube that carries swallowed food from the throat to the stomach.", ["foodpipe", "oesophagus", "esophagus", "भोजन नली", "ग्रासनली"], "Foodpipe, Oesophagus"),
  indexed("Gravity", "G", "The attraction that pulls objects toward Earth and keeps planets in orbit.", ["गुरुत्वाकर्षण"]),
  { term: "Incisor teeth", aliases: ["incisor", "incisors", "कृंतक दाँत"], meaning: "The front teeth used to bite and cut food.", source: {
    kind: "dictionary entry", headword: "Incisor Teeth",
    url: "https://www.divyangjan.depwd.gov.in/islrtc/search.php?id=15396&search=Incisor+Teeth&type=list",
  } },
  indexed("Large intestine", "L", "The part of the digestive tract that absorbs water from remaining food waste.", ["बड़ी आँत", "बड़ी आंत"]),
  indexed("Leaf", "L", "A plant part that usually captures light and makes food for the plant.", ["leaves", "पत्ती"]),
  indexed("Mouth", "M", "The opening where food enters and chewing begins.", ["मुँह", "मुख"]),
  indexed("Oxygen", "O", "A gas that most living things need for respiration and that plants can release during photosynthesis.", ["O2", "O 2", "ऑक्सीजन"]),
  indexed("Photosynthesis", "P", "The process plants use to make sugars from water and carbon dioxide using light.", ["photosynthesis process", "प्रकाश संश्लेषण", "प्रकाशसंश्लेषण"]),
  indexed("Saliva", "S", "Liquid in the mouth that moistens food and helps start digestion.", ["लार"]),
  indexed("Small intestine", "S", "The part of the digestive tract that absorbs most nutrients from digested food.", ["छोटी आँत", "छोटी आंत"]),
  indexed("Solar system", "S", "The Sun and the planets, moons, and other objects that orbit it.", ["सौर मंडल", "सौरमंडल"]),
  indexed("Stomach", "S", "The organ that mixes food with digestive juices.", ["आमाशय"]),
  indexed("Sugar", "S", "A type of carbohydrate that the body can use for energy.", ["sugars", "शर्करा"]),
  indexed("Water", "W", "The liquid living things need to survive.", ["H2O", "H 2 O", "पानी", "जल"]),
];

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

function featureCounts(term: string) {
  const counts = new Map<string, number>();
  for (const word of normalize(term).split(" ").filter(Boolean)) {
    const features = [`word:${word}`];
    const letters = Array.from(`^${word}$`);
    for (let i = 0; i + 2 < letters.length; i++) features.push(`gram:${letters.slice(i, i + 3).join("")}`);
    for (const feature of features) counts.set(feature, (counts.get(feature) ?? 0) + 1);
  }
  return counts;
}

const documents = islVocabulary.map((entry) => ({
  entry,
  names: [entry.term, ...entry.aliases].map(normalize),
  variants: [entry.term, ...entry.aliases].map(featureCounts),
}));
const frequencies = new Map<string, number>();
for (const { variants } of documents) {
  const features = new Set(variants.flatMap((counts) => [...counts.keys()]));
  for (const feature of features) frequencies.set(feature, (frequencies.get(feature) ?? 0) + 1);
}

function vector(counts: Map<string, number>) {
  const weights = new Map([...counts].map(([feature, count]) => {
    const idf = 1 + Math.log((documents.length + 1) / ((frequencies.get(feature) ?? 0) + 1));
    return [feature, (1 + Math.log(count)) * idf * (feature.startsWith("word:") ? 1.15 : 1)] as const;
  }));
  const norm = Math.hypot(...weights.values());
  return new Map([...weights].map(([feature, weight]) => [feature, weight / norm] as const));
}

const index = documents.map(({ entry, names, variants }) => ({ entry, names, vectors: variants.map(vector) }));

export type VocabularyMatch =
  | { status: "exact"; entry: VocabularyEntry; score: 1 }
  | { status: "unavailable"; candidates: { entry: VocabularyEntry; score: number }[] };

export function retrieveVocabulary(term: string): VocabularyMatch {
  const normalized = normalize(term);
  const exact = index.find(({ names }) => names.includes(normalized));
  if (exact) return { status: "exact", entry: exact.entry, score: 1 };
  const query = vector(featureCounts(normalized));
  const ranked = index.map(({ entry, vectors }) => {
    const score = Math.max(...vectors.map((candidate) => {
      let similarity = 0;
      for (const [feature, weight] of query) similarity += weight * (candidate.get(feature) ?? 0);
      return Math.min(1, similarity);
    }));
    return { entry, score };
  });
  return { status: "unavailable", candidates: ranked
    .filter(({ score }) => score >= .32)
    .sort((left, right) => right.score - left.score)
    .slice(0, 2) };
}
