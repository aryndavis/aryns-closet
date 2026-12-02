// The Changelog: the big changes to the closet, newest first, as notebook pages.
import { Icon, Paper, RansomText } from '../components/Scrapbook'
import { changeDate, CHANGES } from '../lib/changelog'

export default function Changelog() {
  return (
    <div className="changelog-page">
      <h1 className="page-title">
        <RansomText text="CHANGELOG" />
        <Icon name="butterfly" className="title-icon" />
      </h1>
      <ol className="changelog">
        {CHANGES.map((change) => (
          <li key={`${change.date}-${change.title}`}>
            <Paper kind="note" label={changeDate(change.date)} seed={change.title}>
              <h2 className="change-title">{change.title}</h2>
              <p>{change.body}</p>
            </Paper>
          </li>
        ))}
      </ol>
    </div>
  )
}
