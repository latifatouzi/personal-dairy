import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import PageHeader from './components/PageHeader'
import Dashboard from './pages/Dashboard'
import Diary from './pages/Diary'
import Moods from './pages/Moods'
import MemoryBox from './pages/MemoryBox'
import Calendar from './pages/Calendar'
import Letters from './pages/Letters'
import Stats from './pages/Stats'
import Settings from './pages/Settings'
import DiaryEditor from './pages/DiaryEditor'
import DiaryEntryView from './pages/DiaryEntryView'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/diary/new" element={<DiaryEditor />} />
        <Route path="/diary/:id" element={<DiaryEntryView />} />
        <Route path="/diary/:id/edit" element={<DiaryEditor />} />
        <Route path="/moods" element={<Moods />} />
        <Route path="/memories" element={<MemoryBox />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/letters" element={<Letters />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/settings" element={<Settings />} />
        <Route
          path="*"
          element={<PageHeader title="Page not found" subtitle="this page got lost..." />}
        />
      </Route>
    </Routes>
  )
}

export default App