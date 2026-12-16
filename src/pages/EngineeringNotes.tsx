// Engineering notes: the features Aryn was excited to build, as photos taped into the scrapbook. The notes open on arynlynn.com.
import { Icon, RansomText, Tape } from '../components/scrapbook'
import { tilt } from '../components/scrapbook/seeded'
import { changeDate } from '../lib/changelog'
import { ALL_NOTES_URL, notePhoto, NOTES, noteUrl } from '../lib/engineeringNotes'

export default function EngineeringNotes() {
  return (
    <div className="notes-page">
      <h1 className="page-title">
        <RansomText text="ENGINEERING" />
        <RansomText text="NOTES" />
        <Icon name="heart" className="title-icon" />
      </h1>
      <p className="notes-intro">The features that got me excited to build this closet and keep improving it. Each note opens on my personal website.</p>
      <ul className="eng-cards">
        {NOTES.map((note, i) => (
          <li key={note.slug}>
            <a className="eng-card" href={noteUrl(note.slug)} target="_blank" rel="noopener" style={tilt(note.slug, 2.5)}>
              <Tape variant={i} className="paper-tape" />
              <img src={notePhoto(note.slug)} alt={note.alt} width={note.width} height={note.height} />
              <span className="eng-date">{changeDate(note.date)}</span>
              <h2 className="eng-title">{note.title}</h2>
              <p>{note.summary}</p>
              <span className="eng-more">
                Read the note <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="notes-intro">
        <a href={ALL_NOTES_URL} target="_blank" rel="noopener">
          See all my engineering notes <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  )
}
