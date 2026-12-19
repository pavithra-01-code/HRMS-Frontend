import { TeamAttendanceView } from '@/modules/team-attendance';

/** TL-3b / M-3b · daily clock-in status for direct reports (Team Lead + Manager / Project Manager). */
export default function TeamAttendance() {
  return (
    <TeamAttendanceView
      title="Team Attendance"
      description="Daily clock-in status for your direct reports. Pending WFH and attendance requests are approved under Attendance Approvals."
      approvalsPath="/attendance/regularizations"
    />
  );
}
