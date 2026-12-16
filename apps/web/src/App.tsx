import { BrowserRouter, Route, Routes } from 'react-router';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { AdminMeetingTypesPage } from './pages/AdminMeetingTypesPage';
import { BookingPage } from './pages/BookingPage';
import { HomePage } from './pages/HomePage';
import { MeetingTypePage } from './pages/MeetingTypePage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/booking/:typeId" element={<MeetingTypePage />} />
        <Route path="/admin/meeting-types" element={<AdminMeetingTypesPage />} />
        <Route path="/admin/bookings" element={<AdminBookingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
