import {
  Calendar24Filled,
  Calendar24Regular,
  Pulse24Filled,
  Pulse24Regular,
  WeatherSunny24Filled,
  WeatherSunny24Regular,
} from "@fluentui/react-icons";
import type { DashboardViewDefinition } from "../types/dashboard";
import { CalendarView } from "./CalendarView";
import { SystemView } from "./SystemView";
import { WeatherView } from "./WeatherView";

export const DASHBOARD_VIEWS: DashboardViewDefinition[] = [
  {
    id: "system",
    label: "Performance",
    subtitle: "CPU, Memory, Storage & Network",
    icon: <Pulse24Regular />,
    activeIcon: <Pulse24Filled />,
    component: SystemView,
  },
  {
    id: "calendar",
    label: "Calendar",
    subtitle: "Clock, Month Grid & Agenda",
    icon: <Calendar24Regular />,
    activeIcon: <Calendar24Filled />,
    component: CalendarView,
  },
  {
    id: "weather",
    label: "Weather",
    subtitle: "Live Conditions & Forecast",
    icon: <WeatherSunny24Regular />,
    activeIcon: <WeatherSunny24Filled />,
    component: WeatherView,
  },
];
