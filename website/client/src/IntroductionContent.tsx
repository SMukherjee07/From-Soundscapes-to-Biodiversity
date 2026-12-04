import { part5QA } from "@/components/journal/part5Content";
import { JournalPages } from "@/components/journal/JournalPages";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Mic2,
  Radio,
  Sparkles,
} from "lucide-react";

const HERO_IMAGE =
  "https://commons.wikimedia.org/wiki/Special:FilePath/White_crowned_sparrows_are_a_common_sight_in_spring_(e6fa9c39-1dd8-b71c-07a3-0e858ce8a402).jpg";

const NOTES = [
  {
    number: "01",
    label: "WHY LISTEN?",
    title: "Every habitat leaves an acoustic trace.",
    text:
      "Biodiversity is often encountered as a list of names, a map of distributions, or a record in a field notebook. But a living landscape is experienced through more than what can be seen. Birds call from branches, understory, wetlands, grasslands, and open sky, often at the same moment and from places that are difficult to observe directly. Their sounds overlap, fade, travel, and return, forming a changing acoustic character for the places they inhabit. A morning recording can therefore preserve something that a brief visual survey may miss: not only which species were present, but something of the activity surrounding them. A visual encounter is fleeting; a recording leaves an auditory trace that can be revisited after the moment itself has passed. That trace can be examined alongside information about place, time, and species. It can also be compared across mornings, landscapes, and seasons. The question is not whether sound can replace observation, but whether it can reveal a different part of the ecological picture. Listening becomes useful precisely because it preserves a dimension of the living environment that is otherwise difficult to hold onto.",
    meta: "ACOUSTIC OBSERVATION",
  },

  {
    number: "02",
    label: "WHY BIRDS?",
    title: "Birds turn presence into sound.",
    text:
      "Birds are unusually expressive inhabitants of a landscape. Their calls and songs are shaped by species, behavior, season, time of day, and the environments in which they live. A dawn chorus in a forest does not sound like an evening in desert scrub, and neither is simply a collection of isolated species calls. The sounds carry traces of movement, territory, communication, and interaction. For this reason, birds offer a useful window into the relationship between organisms and place. Recordings also have a quality that field observations do not: they can be returned to. A recording made years earlier can be heard again, examined under a different question, or compared with observations collected elsewhere. Public repositories have made thousands of such recordings accessible beyond the moment and place in which they were made. Yet an important boundary remains. A recording of one bird is evidence of that recording, not automatically a census of everything living around it. Any ecological interpretation must therefore remain attentive to what the microphone captured, what it did not capture, and what can reasonably be inferred from the difference.",
    meta: "SPECIES + SOUND",
  },

  {
    number: "03",
    label: "THREE LANDSCAPES",
    title: "The same question sounds different in every landscape.",
    text:
      "California, Arizona, and Texas offer three very different settings in which to ask what sound can reveal about biodiversity. California stretches from coastal habitats and forests to wetlands, desert, and chaparral. Arizona moves from the Sonoran Desert into cooler, higher-elevation mountain environments. Texas contains its own broad mosaic of coast, grassland, wetland, forest, and open country. These differences matter because sound does not exist apart from place. The species present, the structure of the habitat, the season, the weather, and even the time of day all shape what reaches a microphone. A pattern that appears meaningful in one region may look very different somewhere else. That difference is not necessarily a problem; it may be part of the ecological signal itself. Comparing regions therefore provides a way to ask which acoustic patterns persist across landscapes and which belong to particular environments. Seasonal and daily changes add another layer, as birds arrive, leave, become active, establish territories, and respond to changing conditions. Across these three regions, the study is less interested in finding one universal sound of biodiversity than in discovering where the relationship between sound and ecology holds—and where it begins to change.",
    meta: "CA · AZ · TX",
  },

  {
    number: "04",
    label: "TWO SOURCES",
    title: "A recording is evidence. It is not the whole landscape.",
    text:
      "The acoustic record is only one way of seeing a biological community. Alongside recordings, independent bird observations can provide another view of which species have been reported in a place and time. The two sources are related, but they are not interchangeable. A microphone records sound that reaches it; an observation records what a person reports seeing or hearing. Each captures part of the environment, and each carries its own gaps and biases. Bringing them together makes it possible to ask a more careful question than whether a recording contains a particular species. It allows the study to examine how acoustic patterns correspond with independently observed ecological patterns. Differences between the two sources are just as informative as agreements. A species may be present but silent, audible but distant, recorded unevenly across locations, or simply absent from the available sample. Geography, season, recording quality, and sampling effort can all shape what appears in the data. The purpose of using both sources is therefore not to force them into agreement, but to understand what each can tell us about the same living landscape.",
    meta: "XENO-CANTO + EBIRD",
  },

  {
    number: "05",
    label: "THE CENTRAL QUESTION",
    title: "Where does a recording end—and an ecological inference begin?",
    text:
      "The promise of acoustic biodiversity research lies in its ability to preserve observations that might otherwise disappear with the moment. A recording can be revisited, compared, measured, and placed alongside observations from other times and places. But the presence of information in a recording does not guarantee that the information is sufficient to describe the surrounding community. Traditional field surveys remain essential because many ecological facts cannot be recovered from sound alone. Acoustic observations are better understood as another window onto the landscape: valuable, repeatable, and necessarily incomplete. The deeper question is how much ecological meaning can be recovered from that window. Does the relationship between acoustic character and observed biodiversity remain stable across regions? Does it change with season, habitat, recording conditions, or sampling effort? Where are acoustic measurements informative, and where do they become uncertain? What matters is not only what the recordings reveal, but where their evidence begins to become uncertain. Ultimately, this study asks a deceptively simple question: when does sound reliably represent biodiversity, and when does it not?",
    meta: "SOUND → EVIDENCE",
  },
  { number: "06", label: "PART 3 · SUPERVISED LEARNING", title: "Can acoustic measurements predict a recording’s region?", text: "Part 3 tests whether labeled acoustic measurements can distinguish recordings from California, Arizona and Texas. Naïve Bayes combines evidence from measurements, while decision trees learn sequences of threshold rules. After geographic review, 236 eligible recordings were divided into 184 development recordings and 52 held-out test recordings, keeping exact-coordinate groups separate. Model settings were frozen before the final test. Multinomial Naïve Bayes classified 27 of 52 recordings correctly (51.9%); the selected depth-3 Gini tree classified 17 (32.7%). These results suggest modest regional discrimination and weak tree generalization. Regional labels are not biodiversity measurements: species composition, recording conditions and sampling can all affect the signal. Further ecological claims require independent biological observations, and further model tuning requires a new untouched evaluation set.", meta: "REGIONAL PREDICTION · NOT BIODIVERSITY" },
{"number": "07", "label": "PART 4 · WHAT A PREDICTION MEANS", "title": "A good prediction needs the right question.", "text": "Part 4 asks what different prediction tasks can legitimately tell us about sound. A continuous acoustic measurement is a different target from a regional category. Linear regression examines whether temporal waveform measurements reconstruct spectral centroid, a description of the frequency distribution in a recording. This relationship helps identify redundancy among acoustic features. It does not establish a relationship with the number of species in a habitat. Binary logistic regression asks whether the same acoustic feature collection distinguishes Texas recordings from those in California and Arizona. AdaBoost returns to the three-state task by combining many simple decision rules. Both classification experiments reveal how sampling and recording conditions can complicate geographic inference. Their settings are chosen using grouped development validation before the additional test comparison. The historical test had already been inspected in Part 3, so the new scores are explicitly described as legacy-test results. Strong reconstruction of an acoustic measurement can coexist with weak regional discrimination. The next biological step still requires independent annotations and new evaluation groups reserved before exploration.", "meta": "MEASUREMENTS · REGIONS · LIMITS"}
];

const QUESTIONS = [
  "How does the acoustic character of recordings differ across California, Arizona, and Texas?",
  "How much acoustic variation occurs among recordings of different bird species?",
  "Which acoustic characteristics tend to vary together?",
  "How do duration, recording quality, season, and time of day differ across regions?",
  "How evenly are species represented within the acquired acoustic sample?",
  "How does the geographic distribution of recordings shape the patterns visible in the data?",
  "How consistently do acoustic characteristics distinguish different groups of recordings?",
  "Can patterns among many acoustic measurements reveal meaningful ecological or geographic structure?",
  "How reliably can acoustic information distinguish species or other meaningful groups across regions?",
  "When does acoustic information provide useful evidence of biodiversity—and when does that evidence become uncertain?",
];

const styles = {
  wrap: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "54px",
    padding: "18px 0 70px",
  },

  /* =========================================================
     HERO
     ========================================================= */

  introHero: {
    position: "relative" as const,
    overflow: "hidden",
    minHeight: "620px",
    borderRadius: "10px",
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "0",
    alignItems: "stretch",
  },

  heroBackground: {
    position: "absolute" as const,
    inset: 0,
    backgroundImage: "url('/images/misty-forest-2.jpg')",
    backgroundSize: "cover",
    backgroundPosition: "center center",
    backgroundRepeat: "no-repeat",
    transform: "scale(1.02)",
  },

  heroOverlay: {
    position: "absolute" as const,
    inset: 0,
    background:
      "linear-gradient(90deg, rgba(4, 24, 18, 0.76) 0%, rgba(4, 24, 18, 0.52) 42%, rgba(4, 24, 18, 0.28) 72%, rgba(4, 24, 18, 0.42) 100%), linear-gradient(180deg, rgba(4, 24, 18, 0.12) 0%, rgba(4, 24, 18, 0.48) 100%)",
  },

  heroContent: {
    position: "relative" as const,
    zIndex: 2,
    width: "100%",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 300px",
    gap: "72px",
    alignItems: "center",
    padding: "64px",
  },

  eyebrow: {
    fontSize: "12px",
    letterSpacing: "0.14em",
    color: "#d8b76a",
    fontWeight: 600,
    margin: "0 0 14px",
  },

  title: {
    fontSize: "clamp(38px, 5vw, 64px)",
    fontWeight: 500,
    margin: "0",
    color: "#f2ebdd",
    lineHeight: 0.98,
    letterSpacing: "-0.035em",
  },

  lead: {
    margin: "24px 0 0",
    maxWidth: "620px",
    lineHeight: 1.65,
    color: "#bfc9c2",
    fontSize: "17px",
  },

  heroStatement: {
    marginTop: "48px",
    display: "flex",
    flexDirection: "column" as const,
    gap: "4px",
    color: "#f2ebdd",
    fontFamily: "Georgia, serif",
    fontSize: "22px",
    lineHeight: 1.2,
    fontStyle: "italic" as const,
    letterSpacing: "-0.01em",
    opacity: 0.92,
  },

  imageCard: {
    position: "relative" as const,
    minHeight: "330px",
    overflow: "hidden",
    borderRadius: "10px",
    border: "1px solid rgba(220, 235, 225, 0.2)",
    background: "rgba(16, 29, 25, 0.45)",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.22)",
  },

  image: {
    width: "100%",
    height: "100%",
    minHeight: "330px",
    objectFit: "cover" as const,
    display: "block",
  },

  imageOverlay: {
    position: "absolute" as const,
    inset: 0,
    background:
      "linear-gradient(180deg, rgba(5,20,15,0.02) 35%, rgba(5,20,15,0.82) 100%)",
  },

  imageLabel: {
    position: "absolute" as const,
    left: "18px",
    right: "18px",
    bottom: "16px",
    color: "#f2ebdd",
    fontSize: "11px",
    letterSpacing: "0.12em",
    lineHeight: 1.5,
  },

  /* =========================================================
     FIELD NOTES
     ========================================================= */

  noteShell: {
    borderTop: "1px solid #2a3530",
    borderBottom: "1px solid #2a3530",
    padding: "30px 0",
  },

  noteHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "24px",
  },

  noteLabel: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    color: "#d8b76a",
    fontSize: "12px",
    letterSpacing: "0.14em",
    fontWeight: 600,
  },

  noteNumber: {
    color: "#e88b72",
    fontSize: "14px",
  },

  noteCounter: {
    color: "#7f8b84",
    fontSize: "12px",
    letterSpacing: "0.1em",
  },

  noteGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 0.72fr) minmax(0, 1.28fr)",
    gap: "42px",
  },

  noteTitle: {
    margin: "0",
    color: "#f2ebdd",
    fontSize: "clamp(28px, 3vw, 42px)",
    lineHeight: 1.05,
    fontWeight: 500,
    letterSpacing: "-0.025em",
  },

  noteText: {
    margin: "0",
    color: "#c9d1cb",
    fontSize: "16px",
    lineHeight: 1.8,
  },

  meta: {
    display: "flex",
    flexWrap: "wrap" as const,
    gap: "10px",
    marginTop: "24px",
  },

  pill: {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    padding: "8px 11px",
    border: "1px solid rgba(220, 235, 225, 0.2)",
    borderRadius: "999px",
    color: "#d3dbd5",
    fontSize: "10px",
    letterSpacing: "0.1em",
    background: "rgba(4, 20, 15, 0.28)",
    backdropFilter: "blur(6px)",
  },

  controls: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
    marginTop: "28px",
  },

  dots: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
  },

  dot: {
    width: "34px",
    height: "3px",
    border: 0,
    padding: 0,
    cursor: "pointer",
    background: "#2a3530",
    transition: "all 180ms ease",
  },

  arrowGroup: {
    display: "flex",
    gap: "8px",
  },

  arrowButton: {
    width: "42px",
    height: "42px",
    display: "grid",
    placeItems: "center",
    border: "1px solid #34423b",
    borderRadius: "50%",
    background: "transparent",
    color: "#f2ebdd",
    cursor: "pointer",
  },

  /* =========================================================
     RESEARCH QUESTIONS
     ========================================================= */

  questionsHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "end",
    gap: "20px",
    marginBottom: "22px",
  },

  questionsTitle: {
    margin: 0,
    color: "#f2ebdd",
    fontSize: "clamp(30px, 4vw, 48px)",
    fontWeight: 500,
    letterSpacing: "-0.03em",
  },

  questionsIntro: {
    maxWidth: "330px",
    margin: 0,
    color: "#8f9b94",
    fontSize: "13px",
    lineHeight: 1.6,
  },

  questionGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "10px",
  },

  questionCard: {
    padding: "20px 20px 22px",
    border: "1px solid #25332d",
    borderRadius: "8px",
    background: "rgba(255,255,255,0.015)",
  },

  questionNumber: {
    color: "#e88b72",
    fontSize: "12px",
    letterSpacing: "0.1em",
    fontWeight: 600,
  },

  questionText: {
    margin: "12px 0 0",
    color: "#e9e6dc",
    fontSize: "14px",
    lineHeight: 1.55,
  },

  thread: {
    margin: "26px 0 0",
    padding: "18px 20px",
    border: "1px solid #2a3530",
    borderRadius: "8px",
    color: "#a9b3ac",
    fontSize: "12px",
    letterSpacing: "0.04em",
    textAlign: "center" as const,
  },
};

export function IntroductionContent() {
  const [activeNote, setActiveNote] = useState(0);
  const [showAllNotes, setShowAllNotes] = useState(false);

  const note = NOTES[activeNote];

  const previousNote = () => {
    setActiveNote((current) =>
      current === 0 ? NOTES.length - 1 : current - 1
    );
  };

  const nextNote = () => {
    setActiveNote((current) =>
      current === NOTES.length - 1 ? 0 : current + 1
    );
  };

  return (
    <JournalPages book="introduction" labels={["Opening notes","Field notes","Sound as data","Research questions", "Q&A"]}>
      {/* =========================================================
          HERO
          ========================================================= */}

      <section style={styles.introHero}>
        {/* Forest background */}
        <div style={styles.heroBackground} />

        {/* Dark green readability overlay */}
        <div style={styles.heroOverlay} />

        {/* Foreground hero content */}
        <div style={styles.heroContent}>
          <div>
            <p style={styles.eyebrow}>
              <span>01</span>&nbsp;&nbsp; INTRODUCTION · FIELD NOTES
            </p>

            <h2 style={styles.title}>Can biodiversity be heard?</h2>

            <p style={styles.lead}>
              A study of bird recordings across California, Arizona, and Texas,
              asking how much ecological information can reasonably be recovered
              from sound.
            </p>

            <div style={styles.meta}>
              <span style={styles.pill}>
                <Mic2 size={13} />
                275 RECORDINGS
              </span>

              <span style={styles.pill}>
                <MapPin size={13} />
                CA · AZ · TX
              </span>

              <span style={styles.pill}>
                <Radio size={13} />
                XENO-CANTO
              </span>
            </div>

            <div style={styles.heroStatement}>
              <span>Different places.</span>
              <span>Different voices.</span>
              <span>A shared planet.</span>
            </div>
          </div>

          <div style={styles.imageCard}>
            <img
              src={HERO_IMAGE}
              alt="White-crowned sparrow in its natural habitat"
              style={styles.image}
            />

            <div style={styles.imageOverlay} />

            <div style={styles.imageLabel}>
              FIELD NOTE / WHITE-CROWNED SPARROW
              <br />
              IMAGE SOURCE: WIKIMEDIA COMMONS
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          FIELD NOTE / ONE PARAGRAPH AT A TIME
          ========================================================= */}

      <section style={styles.noteShell}>
        <button type="button" aria-expanded={showAllNotes} aria-controls="all-field-notes" onClick={() => setShowAllNotes(v => !v)} style={{...styles.arrowButton, width: "auto", padding: "12px 18px", marginBottom: 24}}>{showAllNotes ? "Return to one field note" : "Read all six field notes"}</button>
        <div hidden={!showAllNotes} id="all-field-notes">{NOTES.map(item => <article key={item.number} style={{marginBottom: 28}}><h3 style={styles.noteTitle}>{item.number} · {item.title}</h3><p style={styles.noteText}>{item.text}</p></article>)}</div>
        <div hidden={showAllNotes}>
        <div style={styles.noteHeader}>
          <div style={styles.noteLabel}>
            <span style={styles.noteNumber}>{note.number}</span>
            {note.label}
          </div>

          <span aria-live="polite" style={styles.noteCounter}>
            {String(activeNote + 1).padStart(2, "0")} /{" "}
            {String(NOTES.length).padStart(2, "0")}
          </span>
        </div>

        <div style={styles.noteGrid}>
          <div>
            <h3 style={styles.noteTitle}>{note.title}</h3>

            <div style={styles.meta}>
              <span style={styles.pill}>{note.meta}</span>
            </div>
          </div>

          <div>
            <p key={note.number} className="journal-note-turn" style={styles.noteText}>{note.text}</p>

            <div style={styles.controls}>
              <div style={styles.dots}>
                {NOTES.map((item, index) => (
                  <button
                    key={item.number}
                    aria-label={
                      "Open field note " + String(index + 1)
                    }
                    onClick={() => setActiveNote(index)}
                    style={{
                      ...styles.dot,
                      background:
                        index === activeNote ? "#d8b76a" : "#2a3530",
                      width: index === activeNote ? "48px" : "24px",
                    }}
                  />
                ))}
              </div>

              <div style={styles.arrowGroup}>
                <button
                  onClick={previousNote}
                  aria-label="Previous field note"
                  style={styles.arrowButton}
                >
                  <ArrowLeft size={16} />
                </button>

                <button
                  onClick={nextNote}
                  aria-label="Next field note"
                  style={styles.arrowButton}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* =========================================================
          SOUND AS DATA / SPECTROGRAM
          ========================================================= */}

      <section
        aria-labelledby="spectrogram-heading"
        style={{
          margin: "32px 0 48px",
          padding: "24px",
          background: "rgba(16, 29, 25, 0.55)",
          border: "1px solid rgba(220, 235, 225, 0.2)",
          borderRadius: "10px",
        }}
      >
        <p style={styles.eyebrow}>FROM SOUND TO SIGNAL</p>

        <h2
          id="spectrogram-heading"
          style={styles.questionsTitle}
        >
          A recording becomes a visual pattern.
        </h2>

        <figure style={{ margin: "20px 0 0" }}>
          <img
            src="/figures/spectrograms/typical_clean.png"
            alt="Spectrogram of a clean bird-audio recording, showing how sound energy varies across frequencies and time."
            loading="lazy"
            style={{
              display: "block",
              width: "100%",
              maxHeight: "380px",
              objectFit: "contain",
              background: "#101d19",
              borderRadius: "8px",
              border: "1px solid rgba(220, 235, 225, 0.15)",
            }}
          />

          <figcaption
            style={{
              marginTop: "12px",
              color: "#c7cdbf",
              fontSize: "12px",
              lineHeight: 1.7,
            }}
          >
            <strong>FIELD NOTE / ACOUSTIC EVIDENCE</strong> — A spectrogram represents
            sound across time and frequency. In this project, recordings
            are converted into numerical acoustic features that can be
            explored using PCA and clustering. These representations
            help summarize recordings, but they do not independently
            establish species identity or ecological condition.
          </figcaption>
        </figure>
      </section>



      {/* =========================================================
          RESEARCH QUESTIONS
          ========================================================= */}

      <section>
        <div style={styles.questionsHeader}>
          <div>
            <p style={styles.eyebrow}>RESEARCH THREAD</p>

            <h2 style={styles.questionsTitle}>
              What can listening reveal?
            </h2>
          </div>

          <p style={styles.questionsIntro}>
            Ten questions move from describing the recordings toward testing
            their ecological meaning.
          </p>
        </div>

        <div style={styles.questionGrid}>
          {QUESTIONS.map((question, index) => (
            <div style={styles.questionCard} key={index}>
              <span style={styles.questionNumber}>
                {String(index + 1).padStart(2, "0")}
              </span>

              <p style={styles.questionText}>{question}</p>
            </div>
          ))}
        </div>

        <p style={styles.thread}>
          <Sparkles
            size={13}
            style={{
              verticalAlign: "middle",
              marginRight: "6px",
            }}
          />
          DESCRIPTION&nbsp;&nbsp; → &nbsp;&nbsp;STRUCTURE&nbsp;&nbsp; →
          &nbsp;&nbsp;PREDICTION&nbsp;&nbsp; → &nbsp;&nbsp;ECOLOGICAL
          INTERPRETATION
        </p>
      </section>
      <section className="research-page"><h2>Q&amp;A</h2><p>Answers updated with the expanded collection and separate external test.</p>{part5QA.blocks.map((block,i) => block.kind === "heading" ? <h3 key={i}>{block.text}</h3> : block.kind === "paragraph" ? <p key={i}>{block.text}</p> : null)}</section>
    </JournalPages>
  );
}
