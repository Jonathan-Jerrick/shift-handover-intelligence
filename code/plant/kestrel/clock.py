"""Demo clock: every date in the plant is an offset from one anchor day.

The anchor (day D) is the day whose Shift B hands over to Shift C "tonight".
Shift C of day D runs 22:00 on D to 06:00 on D+1.
"""
from datetime import date, datetime, time, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))

SHIFTS = {
    "A": {"name": "Shift A (morning)", "start": time(6, 0), "end": time(14, 0)},
    "B": {"name": "Shift B (afternoon)", "start": time(14, 0), "end": time(22, 0)},
    "C": {"name": "Shift C (night)", "start": time(22, 0), "end": time(6, 0)},
}
NEXT_SHIFT = {"A": "B", "B": "C", "C": "A"}


class Clock:
    def __init__(self, anchor: date):
        self.anchor = anchor

    def day(self, offset: int) -> date:
        return self.anchor + timedelta(days=offset)

    def at(self, offset: int, hhmm: str) -> datetime:
        h, m = map(int, hhmm.split(":"))
        return datetime.combine(self.day(offset), time(h, m), tzinfo=IST)

    def on_shift(self, shift_day: int, shift: str, hhmm: str) -> datetime:
        """Wall-clock time of hhmm inside the shift that starts on shift_day.
        Shift C runs past midnight, so its early-morning hours fall on the next day."""
        h, _ = map(int, hhmm.split(":"))
        extra = 1 if shift == "C" and h < 12 else 0
        return self.at(shift_day + extra, hhmm)

    def shift_start(self, offset: int, shift: str) -> datetime:
        return datetime.combine(self.day(offset), SHIFTS[shift]["start"], tzinfo=IST)

    def shift_end(self, offset: int, shift: str) -> datetime:
        end_day = offset + 1 if shift == "C" else offset
        return datetime.combine(self.day(end_day), SHIFTS[shift]["end"], tzinfo=IST)

    @staticmethod
    def label(d: date) -> str:
        return d.strftime("%a %d %b")

    @staticmethod
    def iso(d: date) -> str:
        return d.isoformat()

    @staticmethod
    def compact(d: date) -> str:
        return d.strftime("%m%d")
