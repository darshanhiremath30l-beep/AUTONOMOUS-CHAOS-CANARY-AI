import time
import logging

logging.basicConfig(level=logging.INFO, format="[Worker %(asctime)s] %(levelname)s: %(message)s")
logger = logging.getLogger("chaos_worker")

def start_worker():
    logger.info("FaultNova Worker initialized.")
    logger.info("Ready to accept background Playwright and Network simulation jobs...")
    try:
        while True:
            time.sleep(10)
    except KeyboardInterrupt:
        logger.info("Worker stopped.")

if __name__ == "__main__":
    start_worker()
