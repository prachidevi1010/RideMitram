export type Vehicle = "cab" | "auto" | "bike";

export interface Ride {
  id: number;
  pickup: string;
  drop: string;
  km: number;
  fare: number;
  eta: number; // minutes
  vehicle: Vehicle;
}

export const RIDES: Ride[] = [
  { id: 1, pickup: "Sector 29 Gurugram", drop: "Cyber Hub", km: 4, fare: 200, eta: 6, vehicle: "cab" },
  { id: 2, pickup: "Andheri West", drop: "BKC", km: 11, fare: 320, eta: 5, vehicle: "cab" },
  { id: 3, pickup: "Indiranagar", drop: "Whitefield", km: 17, fare: 450, eta: 8, vehicle: "cab" },
  { id: 4, pickup: "Connaught Place", drop: "Hauz Khas", km: 12, fare: 280, eta: 7, vehicle: "cab" },
  { id: 5, pickup: "Saket", drop: "Nehru Place", km: 6, fare: 120, eta: 4, vehicle: "auto" },
  { id: 6, pickup: "Dadar", drop: "Powai", km: 14, fare: 340, eta: 9, vehicle: "cab" },
  { id: 7, pickup: "Koramangala", drop: "HSR Layout", km: 4, fare: 90, eta: 3, vehicle: "auto" },
  { id: 8, pickup: "Hitech City", drop: "Gachibowli", km: 5, fare: 110, eta: 5, vehicle: "auto" },
  { id: 9, pickup: "T Nagar", drop: "Adyar", km: 7, fare: 150, eta: 4, vehicle: "auto" },
  { id: 10, pickup: "Salt Lake Sector 5", drop: "Park Street", km: 12, fare: 300, eta: 10, vehicle: "cab" },
  { id: 11, pickup: "Noida Sector 62", drop: "Sector 18", km: 6, fare: 70, eta: 3, vehicle: "bike" },
  { id: 12, pickup: "Bandra", drop: "Lower Parel", km: 8, fare: 95, eta: 4, vehicle: "bike" },
  { id: 13, pickup: "Jayanagar", drop: "MG Road", km: 9, fare: 110, eta: 5, vehicle: "bike" },
  { id: 14, pickup: "Madhapur", drop: "Banjara Hills", km: 8, fare: 100, eta: 6, vehicle: "bike" },
  { id: 15, pickup: "Rajouri Garden", drop: "Dwarka Sector 21", km: 13, fare: 260, eta: 8, vehicle: "cab" },
];

let lastIdx = -1;

export function randomRide(): Ride {
  let idx = Math.floor(Math.random() * RIDES.length);
  // avoid repeating the same one twice in a row when possible
  if (RIDES.length > 1) {
    let guard = 0;
    while (idx === lastIdx && guard < 5) {
      idx = Math.floor(Math.random() * RIDES.length);
      guard++;
    }
  }
  lastIdx = idx;
  return RIDES[idx];
}

export function nextRideDelayMs(): number {
  // 20 to 40 seconds
  return 20000 + Math.floor(Math.random() * 20000);
}

export const VEHICLE_LABELS: Record<Vehicle, string> = {
  cab: "Cab",
  auto: "Auto",
  bike: "Bike",
};
