using System.Drawing;
using System.Windows.Forms;

namespace project
{
    public class RotationController
    {
        private const float ManualStep = 5.0f;
        private const float MouseSensitivity = 0.4f;

        private const float PyramidSpeedY = 1.2f;
        private const float CubeSpeedY = 0.2f;

        private Point _lastMousePosition;
        private bool _isDragging;

        public float AngleX { get; private set; }
        public float AngleY { get; private set; }
        public float AngleZ { get; private set; }

        public float PyramidAngleY { get; private set; }
        public float CubeAngleY { get; private set; }

        public bool IsAutoRotating { get; private set; }

        public RotationController()
        {
            Reset();
        }

        public void Reset()
        {
            AngleX = 25.0f;
            AngleY = -30.0f;
            AngleZ = 0.0f;
            PyramidAngleY = 0.0f;
            CubeAngleY = 0.0f;
            IsAutoRotating = true;
        }

        public void OnTimerTick()
        {
            if (!IsAutoRotating)
            {
                return;
            }

            PyramidAngleY = NormalizeAngle(PyramidAngleY + PyramidSpeedY);
            CubeAngleY = NormalizeAngle(CubeAngleY + CubeSpeedY);
        }

        public void OnMouseDown(Point location, MouseButtons button)
        {
            if (button == MouseButtons.Left)
            {
                _isDragging = true;
                _lastMousePosition = location;
            }
        }

        public bool OnMouseMove(Point location)
        {
            if (!_isDragging)
            {
                return false;
            }

            int deltaX = location.X - _lastMousePosition.X;
            int deltaY = location.Y - _lastMousePosition.Y;

            AngleY = NormalizeAngle(AngleY + deltaX * MouseSensitivity);
            AngleX = NormalizeAngle(AngleX + deltaY * MouseSensitivity);

            _lastMousePosition = location;
            return true;
        }

        public void OnMouseUp(MouseButtons button)
        {
            if (button == MouseButtons.Left)
            {
                _isDragging = false;
            }
        }

        public bool HandleKeyDown(Keys keyCode)
        {
            switch (keyCode)
            {
                case Keys.W:
                    AngleX = NormalizeAngle(AngleX - ManualStep);
                    return true;
                case Keys.S:
                    AngleX = NormalizeAngle(AngleX + ManualStep);
                    return true;
                case Keys.A:
                    AngleY = NormalizeAngle(AngleY - ManualStep);
                    return true;
                case Keys.D:
                    AngleY = NormalizeAngle(AngleY + ManualStep);
                    return true;
                case Keys.Q:
                    AngleZ = NormalizeAngle(AngleZ + ManualStep);
                    return true;
                case Keys.E:
                    AngleZ = NormalizeAngle(AngleZ - ManualStep);
                    return true;
                case Keys.Space:
                    IsAutoRotating = !IsAutoRotating;
                    return true;
                case Keys.R:
                    Reset();
                    return true;
                default:
                    return false;
            }
        }

        private static float NormalizeAngle(float angle)
        {
            angle %= 360.0f;
            if (angle < 0.0f)
            {
                angle += 360.0f;
            }
            return angle;
        }
    }
}