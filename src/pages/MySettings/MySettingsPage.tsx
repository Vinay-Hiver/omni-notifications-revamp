// My Settings: opened from "My Settings" in the avatar menu (bottom left of the Main nav).
// Design from github.com/Vinay-Hiver/omni-notifications (SettingsPage), rebuilt with HOT components and tokens.
// Notifications Settings: ./NotificationSettings.tsx (three versions, data in ./notificationsData.ts).
import { useState } from 'react'
import { PageLayout } from '../../patterns/PageLayout'
import { MainNav } from '../../patterns/MainNav'
import { navSampleFooterItems, navSampleItems, navSampleUserMenu } from '../../patterns/MainNav/sampleData'
import { SubNav } from '../../patterns/SubNav'
import { Button } from '../../components/Button'
import { SelectButton } from './SelectButton'
import { NotificationSettings, type Approach } from './NotificationSettings'
import { UNDO_SEND_OPTIONS } from './data'
import './MySettingsPage.css'

type Section = 'compose' | 'personal' | 'notifications'

export function MySettingsPage({ approach = 1, onApproachChange, onNavChange, onMenuSelect }: { approach?: Approach; onApproachChange?: (a: Approach) => void; onNavChange?: (id: string) => void; onMenuSelect?: (menu: 'user' | 'help', id: string) => void }) {
  const [section, setSection] = useState<Section>('notifications')

  return (
    <PageLayout
      variant="home"
      nav={<MainNav items={navSampleItems} footerItems={navSampleFooterItems} value="" onChange={onNavChange} onMenuSelect={onMenuSelect} user={{ initial: 'A', name: 'Aarav Mehta' }} userMenu={navSampleUserMenu} />}
      sidebar={
        <SubNav
          title="My Settings"
          switcher="plain"
          items={[
            { id: 'compose', label: 'Compose Settings', icon: 'compose' },
            { id: 'personal', label: 'Personal Inbox', icon: 'personal' },
            { id: 'notifications', label: 'Notifications Settings', icon: 'notification' },
          ]}
          value={section}
          onChange={(id) => setSection(id as Section)}
        />
      }
    >
      <div className="my-settings">
        {section === 'compose' && <ComposeSettings />}
        {section === 'personal' && (
          <main className="my-settings__main">
            <h1 className="text-display-md my-settings__title">Personal Inbox</h1>
            <p className="text-body-md-regular my-settings__subtle">Not designed yet.</p>
          </main>
        )}
        {section === 'notifications' && <NotificationSettings approach={approach} onApproachChange={onApproachChange} />}
      </div>
    </PageLayout>
  )
}

/* ---------- Compose ---------- */

function ComposeSettings() {
  const [undo, setUndo] = useState(UNDO_SEND_OPTIONS[0].value)
  const [saved, setSaved] = useState(UNDO_SEND_OPTIONS[0].value)
  return (
    <>
      <main className="my-settings__main">
        <h1 className="text-display-md my-settings__title">Compose settings</h1>
        <section className="my-settings__section">
          <div>
            <h3 className="text-body-lg-semibold my-settings__title">Undo Send</h3>
            <p className="text-body-md-regular my-settings__subtle">Undo email sending within your preferred timeframe after pressing Send.</p>
          </div>
          <SelectButton options={UNDO_SEND_OPTIONS} value={undo} onChange={setUndo} wide />
        </section>
      </main>
      <footer className="my-settings__footer">
        <Button variant="primary" size="sm" disabled={undo === saved} onClick={() => setSaved(undo)}>Save</Button>
      </footer>
    </>
  )
}
