using System.Drawing;
using OpenTK.Graphics.OpenGL;

namespace project
{
    public class SceneRenderer
    {
        private readonly HexagonalPyramid _pyramid;
        private readonly WireframeCube _cube;

        public SceneRenderer(HexagonalPyramid pyramid, WireframeCube cube)
        {
            _pyramid = pyramid;
            _cube = cube;
        }

        public void Initialize()
        {
            GL.ClearColor(Color.FromArgb(245, 246, 250));
            GL.Enable(EnableCap.DepthTest);
            GL.DepthFunc(DepthFunction.Less);
            GL.ShadeModel(ShadingModel.Smooth);
            GL.Enable(EnableCap.LineSmooth);
            GL.Hint(HintTarget.LineSmoothHint, HintMode.Nicest);
        }

        public void UpdateProjection(int width, int height)
        {
            if (height <= 0)
            {
                height = 1;
            }

            GL.Viewport(0, 0, width, height);

            double aspectRatio = (double)width / height;
            double near = 1.5;
            double far = 20.0;
            double top = 1.0;
            double bottom = -1.0;
            double left = -top * aspectRatio;
            double right = top * aspectRatio;

            GL.MatrixMode(MatrixMode.Projection);
            GL.LoadIdentity();
            GL.Frustum(left, right, bottom, top, near, far);

            GL.MatrixMode(MatrixMode.Modelview);
            GL.LoadIdentity();
        }

        public void Render(RotationController controller)
        {
            GL.Clear(ClearBufferMask.ColorBufferBit | ClearBufferMask.DepthBufferBit);

            GL.MatrixMode(MatrixMode.Modelview);
            GL.LoadIdentity();

            GL.PushMatrix();

            GL.Translate(0.0f, 0.0f, -5.0f);
            GL.Rotate(controller.AngleX, 1.0f, 0.0f, 0.0f);
            GL.Rotate(controller.AngleY, 0.0f, 1.0f, 0.0f);
            GL.Rotate(controller.AngleZ, 0.0f, 0.0f, 1.0f);

            GL.PushMatrix();
            GL.Rotate(controller.PyramidAngleY, 0.0f, 1.0f, 0.0f);
            _pyramid.Draw();
            GL.PopMatrix();

            GL.PushMatrix();
            GL.Rotate(controller.CubeAngleY, 0.0f, 1.0f, 0.0f);
            _cube.Draw();
            GL.PopMatrix();

            GL.PopMatrix();
        }
    }
}