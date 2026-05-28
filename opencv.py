import cv2
import os

def capture_image(output_directory="captured_images", image_name="captured_image.jpg"):
    # Create the output directory if it does not exist
    if not os.path.exists(output_directory):
        os.makedirs(output_directory)

    # Open the camera
    cap = cv2.VideoCapture(0)

    if not cap.isOpened():
        print("Error: Could not open the camera.")
        return

    print("Press 'c' to capture the image, or 'q' to quit.")

    while True:
        # Read a frame from the camera
        ret, frame = cap.read()
        if not ret:
            print("Error: Failed to capture the frame.")
            break

        # Display the live camera feed
        cv2.imshow("Camera - Press 'c' to capture", frame)

        # Wait for key press
        key = cv2.waitKey(1) & 0xFF

        if key == ord('c'):  # Press 'c' to capture the image
            image_path = os.path.join(output_directory, image_name)
            cv2.imwrite(image_path, frame)
            print(f"Image saved as: {image_path}")
            break
        elif key == ord('q'):  # Press 'q' to quit
            print("Exiting without saving.")
            break

    # Release the camera and close the window
    cap.release()
    cv2.destroyAllWindows()

# Example usage
capture_image()

