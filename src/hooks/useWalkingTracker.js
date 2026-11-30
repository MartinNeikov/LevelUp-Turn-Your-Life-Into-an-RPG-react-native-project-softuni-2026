import { useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Location from "expo-location";

const MAX_ACCURACY_METERS = 20;
const MAX_GAP_SECONDS = 15;
const MIN_WALKING_SPEED = 0.4;
const MAX_WALKING_SPEED = 3;

function getDistanceMeters(first, second) {
  const earthRadius = 6371000;
  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(
    second.latitude - first.latitude,
  );

  const longitudeDifference = toRadians(
    second.longitude - first.longitude,
  );

  const firstLatitude = toRadians(first.latitude);
  const secondLatitude = toRadians(second.latitude);

  const value =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  const safeValue = Math.min(1, Math.max(0, value));

  return (
    2 *
    earthRadius *
    Math.atan2(Math.sqrt(safeValue), Math.sqrt(1 - safeValue))
  );
}

export default function useWalkingTracker(isTracking) {
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [movingSeconds, setMovingSeconds] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!isTracking) return;

    let isActive = true;
    let subscription = null;
    let requestId = 0;
    let previousPosition = null;
    let totalDistance = 0;
    let totalMovingSeconds = 0;
    let lastMovementAt = 0;

    setDistanceMeters(0);
    setMovingSeconds(0);
    setIsMoving(false);
    setErrorMessage("");

    function stopListening() {
      requestId += 1;
      subscription?.remove();
      subscription = null;
      previousPosition = null;
      lastMovementAt = 0;
    }

    async function startListening() {
      const currentRequest = ++requestId;

      function canContinue() {
        return (
          isActive &&
          currentRequest === requestId &&
          AppState.currentState === "active"
        );
      }

      setIsChecking(true);
      setErrorMessage("");

      try {
        let permission = await Location.getForegroundPermissionsAsync();

        if (!canContinue()) return;

        if (!permission.granted && permission.canAskAgain) {
          permission = await Location.requestForegroundPermissionsAsync();
        }

        if (!canContinue()) return;

        if (!permission.granted) {
          setErrorMessage(
            "Location permission is required. Enable it in your phone settings.",
          );
          return;
        }

        const servicesEnabled = await Location.hasServicesEnabledAsync();

        if (!canContinue()) return;

        if (!servicesEnabled) {
          setErrorMessage(
            "Location services are disabled. Enable GPS and reopen this quest.",
          );
          return;
        }

        const listener = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 2000,
            distanceInterval: 0,
          },
          (position) => {
            if (!canContinue()) return;

            const { coords, timestamp } = position;

            const isValid =
              Number.isFinite(coords.latitude) &&
              Number.isFinite(coords.longitude) &&
              Number.isFinite(coords.accuracy) &&
              coords.accuracy >= 0 &&
              coords.accuracy <= MAX_ACCURACY_METERS &&
              Number.isFinite(timestamp) &&
              Math.abs(Date.now() - timestamp) <= 15000;

            if (!isValid) {
              previousPosition = null;
              setIsMoving(false);
              setErrorMessage(
                "Waiting for an accurate GPS signal. Try moving outdoors.",
              );
              return;
            }

            setErrorMessage("");

            if (!previousPosition) {
              previousPosition = position;
              return;
            }

            const elapsedSeconds =
              (timestamp - previousPosition.timestamp) / 1000;

            if (elapsedSeconds <= 0) return;

            if (elapsedSeconds > MAX_GAP_SECONDS) {
              previousPosition = position;
              setIsMoving(false);
              return;
            }

            const distance = getDistanceMeters(
              previousPosition.coords,
              coords,
            );

            const minimumDistance = Math.max(
              3,
              (previousPosition.coords.accuracy + coords.accuracy) / 4,
            );

            // Изчакваме достатъчно преместване, за да намалим GPS шума.
            if (distance < minimumDistance) return;

            const speed = distance / elapsedSeconds;

            previousPosition = position;

            if (
              speed < MIN_WALKING_SPEED ||
              speed > MAX_WALKING_SPEED ||
              (
                Number.isFinite(coords.speed) &&
                coords.speed > MAX_WALKING_SPEED
              )
            ) {
              setIsMoving(false);
              return;
            }

            totalDistance += distance;
            totalMovingSeconds += elapsedSeconds;
            lastMovementAt = Date.now();

            setDistanceMeters(Math.floor(totalDistance));
            setMovingSeconds(Math.floor(totalMovingSeconds));
            setIsMoving(true);
          },
          () => {
            if (!canContinue()) return;

            previousPosition = null;
            setIsMoving(false);
            setErrorMessage(
              "Could not receive your location. Check GPS and reopen this quest.",
            );
          },
        );

        if (!canContinue()) {
          listener.remove();
          return;
        }

        subscription = listener;
      } catch (error) {
        if (canContinue()) {
          console.error("Failed to track walking:", error);
          setErrorMessage(
            "Could not start GPS tracking. Please reopen this quest.",
          );
        }
      } finally {
        if (isActive && currentRequest === requestId) {
          setIsChecking(false);
        }
      }
    }

    const movementInterval = setInterval(() => {
      if (isActive && Date.now() - lastMovementAt > 5000) {
        setIsMoving(false);
      }
    }, 1000);

    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextState) => {
        stopListening();
        setIsMoving(false);

        if (nextState === "active") {
          startListening();
        } else {
          setIsChecking(false);
        }
      },
    );

    if (AppState.currentState === "active") {
      startListening();
    }

    return () => {
      isActive = false;
      stopListening();
      clearInterval(movementInterval);
      appStateSubscription.remove();
    };
  }, [isTracking]);

  return {
    distanceMeters,
    movingSeconds,
    isChecking,
    isMoving,
    errorMessage,
  };
}