using System.Windows.Forms;

namespace project
{
    public class RotationController
    {
        private const float ManualStep = 5.0f;
        private const float TimerStep = 1.0f;

        public float SceneAngleX { get; private set; }
        public float SceneAngleY { get; private set; }
        public float OrbitAngle { get; private set; }
        public bool IsAutoRotating { get; private set; }

        public RotationController()
        {
            Reset();
        }

        public void Reset()
        {
            SceneAngleX = 20.0f;
            SceneAngleY = 0.0f;
            OrbitAngle = 0.0f;
            IsAutoRotating = true;
        }

        public void OnTimerTick()
        {
            if (!IsAutoRotating) return;

            OrbitAngle = NormalizeAngle(OrbitAngle + TimerStep);
        }

        public bool HandleKeyDown(Keys keyCode)
        {
            switch (keyCode)
            {
                case Keys.W:
                    SceneAngleX = NormalizeAngle(SceneAngleX - ManualStep);
                    return true;
                case Keys.S:
                    SceneAngleX = NormalizeAngle(SceneAngleX + ManualStep);
                    return true;
                case Keys.A:
                    SceneAngleY = NormalizeAngle(SceneAngleY - ManualStep);
                    return true;
                case Keys.D:
                    SceneAngleY = NormalizeAngle(SceneAngleY + ManualStep);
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
            return angle < 0.0f ? angle + 360.0f : angle;
        }
    }
}