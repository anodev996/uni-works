# Лабораторная #6, вариант 2

```csharp
// =========================================================================================
// ОБНОВЛЕННЫЕ МАТЕРИАЛЫ К ЛАБОРАТОРНОЙ РАБОТЕ №6 (ВАРИАНТ 2)
// ТЕМА: "Вращение сцены мышью (Drag & Drop) и раздельные скорости вращения фигур"
// =========================================================================================

using System;
using System.Drawing;
using System.Windows.Forms;
using OpenTK;
using OpenTK.Graphics.OpenGL;

namespace project
{
    // =====================================================================================
    // МОДУЛЬ 1: HexagonalPyramid.cs
    // -------------------------------------------------------------------------------------
    // Преподавательское примечание:
    // Построение шестиугольной пирамиды. Отрисовывается 6 боковых цветных треугольных граней
    // и 1 основание. Используется PolygonOffset для чистой отрисовки проволочных ребер.
    // =====================================================================================
    public class HexagonalPyramid
    {
        private readonly Vector3[] _baseVertices;
        private readonly Vector3 _apex;

        public HexagonalPyramid(float radius = 1.0f, float height = 2.0f)
        {
            _baseVertices = new Vector3[6];
            float halfHeight = height / 2.0f;
            _apex = new Vector3(0.0f, halfHeight, 0.0f);

            for (int i = 0; i < 6; i++)
            {
                double rad = i * Math.PI / 3.0;
                float x = (float)(radius * Math.Cos(rad));
                float z = (float)(radius * Math.Sin(rad));
                _baseVertices[i] = new Vector3(x, -halfHeight, z);
            }
        }

        public void Draw()
        {
            GL.Enable(EnableCap.PolygonOffsetFill);
            GL.PolygonOffset(1.0f, 1.0f);

            DrawFaces();

            GL.Disable(EnableCap.PolygonOffsetFill);

            DrawEdges();
        }

        private void DrawFaces()
        {
            Vector3[] faceColors = new Vector3[]
            {
                new Vector3(0.90f, 0.22f, 0.21f),
                new Vector3(0.30f, 0.69f, 0.31f),
                new Vector3(0.13f, 0.59f, 0.95f),
                new Vector3(0.98f, 0.76f, 0.03f),
                new Vector3(0.61f, 0.15f, 0.69f),
                new Vector3(0.00f, 0.74f, 0.83f)
            };

            GL.Begin(PrimitiveType.Triangles);
            for (int i = 0; i < 6; i++)
            {
                int next = (i + 1) % 6;
                GL.Color3(faceColors[i]);
                GL.Vertex3(_apex);
                GL.Vertex3(_baseVertices[i]);
                GL.Vertex3(_baseVertices[next]);
            }
            GL.End();

            GL.Begin(PrimitiveType.Polygon);
            GL.Color3(0.95f, 0.45f, 0.15f);
            for (int i = 5; i >= 0; i--)
            {
                GL.Vertex3(_baseVertices[i]);
            }
            GL.End();
        }

        private void DrawEdges()
        {
            GL.LineWidth(1.5f);
            GL.Color3(0.1f, 0.1f, 0.1f);

            GL.Begin(PrimitiveType.Lines);
            for (int i = 0; i < 6; i++)
            {
                int next = (i + 1) % 6;
                GL.Vertex3(_baseVertices[i]);
                GL.Vertex3(_baseVertices[next]);

                GL.Vertex3(_apex);
                GL.Vertex3(_baseVertices[i]);
            }
            GL.End();
        }
    }

    // =====================================================================================
    // МОДУЛЬ 2: WireframeCube.cs
    // -------------------------------------------------------------------------------------
    // Преподавательское примечание:
    // Каркасный куб, описывающий пирамиду. Рисуются 12 ребер с помощью PrimitiveType.Lines.
    // =====================================================================================
    public class WireframeCube
    {
        private readonly float _size;

        public WireframeCube(float size = 2.4f)
        {
            _size = size / 2.0f;
        }

        public void Draw()
        {
            GL.LineWidth(2.0f);
            GL.Color3(0.15f, 0.15f, 0.20f);

            float s = _size;

            GL.Begin(PrimitiveType.Lines);

            GL.Vertex3(-s, -s, -s); GL.Vertex3(s, -s, -s);
            GL.Vertex3(s, -s, -s); GL.Vertex3(s, s, -s);
            GL.Vertex3(s, s, -s); GL.Vertex3(-s, s, -s);
            GL.Vertex3(-s, s, -s); GL.Vertex3(-s, -s, -s);

            GL.Vertex3(-s, -s, s); GL.Vertex3(s, -s, s);
            GL.Vertex3(s, -s, s); GL.Vertex3(s, s, s);
            GL.Vertex3(s, s, s); GL.Vertex3(-s, s, s);
            GL.Vertex3(-s, s, s); GL.Vertex3(-s, -s, s);

            GL.Vertex3(-s, -s, -s); GL.Vertex3(-s, -s, s);
            GL.Vertex3(s, -s, -s); GL.Vertex3(s, -s, s);
            GL.Vertex3(s, s, -s); GL.Vertex3(s, s, s);
            GL.Vertex3(-s, s, -s); GL.Vertex3(-s, s, s);

            GL.End();
        }
    }

    // =====================================================================================
    // МОДУЛЬ 3: RotationController.cs
    // -------------------------------------------------------------------------------------
    // Преподавательское примечание:
    // В данном классе расширена логика управления:
    // 1. Добавлено отслеживание ЛКМ и Drag мышью для ориентации всей 3D-сцены по X и Y.
    // 2. Введены раздельные углы автовращения: PyramidAngleY и CubeAngleY.
    //    Различные инкременты PyramidSpeedY (0.9 град/тик) и CubeSpeedY (0.35 град/тик)
    //    обеспечивают вращение куба и шестиугольной пирамиды с разной скоростью.
    // =====================================================================================
    public class RotationController
    {
        private const float ManualStep = 5.0f;
        private const float MouseSensitivity = 0.4f; // Коэффициент чувствительности мыши

        // Константы разных скоростей вращения для пирамиды и куба
        private const float PyramidSpeedY = 0.9f;
        private const float CubeSpeedY = 0.35f;

        private Point _lastMousePosition;
        private bool _isDragging;

        // Углы поворота всей сцены (управляются клавиатурой и drag мышью)
        public float AngleX { get; private set; }
        public float AngleY { get; private set; }
        public float AngleZ { get; private set; }

        // Собственные независимые углы вращения объектов во времени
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

        // Вызывается по тику таймера для расчета смещений с разной скоростью
        public void OnTimerTick()
        {
            if (!IsAutoRotating)
            {
                return;
            }

            PyramidAngleY = NormalizeAngle(PyramidAngleY + PyramidSpeedY);
            CubeAngleY = NormalizeAngle(CubeAngleY + CubeSpeedY);
        }

        // Обработка нажатия кнопки мыши
        public void OnMouseDown(Point location, MouseButtons button)
        {
            if (button == MouseButtons.Left)
            {
                _isDragging = true;
                _lastMousePosition = location;
            }
        }

        // Обработка перемещения мыши с зажатой ЛКМ
        public bool OnMouseMove(Point location)
        {
            if (!_isDragging)
            {
                return false;
            }

            int deltaX = location.X - _lastMousePosition.X;
            int deltaY = location.Y - _lastMousePosition.Y;

            // Смещение курсора по X вращает сцену вокруг оси Y, а по Y — вокруг оси X
            AngleY = NormalizeAngle(AngleY + deltaX * MouseSensitivity);
            AngleX = NormalizeAngle(AngleX + deltaY * MouseSensitivity);

            _lastMousePosition = location;
            return true;
        }

        // Обработка отпускания кнопки мыши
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
                case Keys.Up:
                    AngleX = NormalizeAngle(AngleX - ManualStep);
                    return true;
                case Keys.Down:
                    AngleX = NormalizeAngle(AngleX + ManualStep);
                    return true;
                case Keys.Left:
                    AngleY = NormalizeAngle(AngleY - ManualStep);
                    return true;
                case Keys.Right:
                    AngleY = NormalizeAngle(AngleY + ManualStep);
                    return true;
                case Keys.PageUp:
                    AngleZ = NormalizeAngle(AngleZ + ManualStep);
                    return true;
                case Keys.PageDown:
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

    // =====================================================================================
    // МОДУЛЬ 4: SceneRenderer.cs
    // -------------------------------------------------------------------------------------
    // Преподавательское примечание:
    // Рендерер применяет общее преобразование поворота сцены (пользовательский обзор),
    // после чего через изоляцию матриц GL.PushMatrix() / GL.PopMatrix() применяет индивидуальные
    // углы вращения PyramidAngleY и CubeAngleY к соответствующим телам.
    // =====================================================================================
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
            if (height <= 0) height = 1;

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

            // Общий сдвиг и вращение обзора (управляется клавишами и мышью)
            GL.Translate(0.0f, 0.0f, -5.0f);
            GL.Rotate(controller.AngleX, 1.0f, 0.0f, 0.0f);
            GL.Rotate(controller.AngleY, 0.0f, 1.0f, 0.0f);
            GL.Rotate(controller.AngleZ, 0.0f, 0.0f, 1.0f);

            // 1. Индивидуальное вращение шестиугольной пирамиды
            GL.PushMatrix();
            GL.Rotate(controller.PyramidAngleY, 0.0f, 1.0f, 0.0f);
            _pyramid.Draw();
            GL.PopMatrix();

            // 2. Индивидуальное вращение куба (с другой скоростью)
            GL.PushMatrix();
            GL.Rotate(controller.CubeAngleY, 0.0f, 1.0f, 0.0f);
            _cube.Draw();
            GL.PopMatrix();

            GL.PopMatrix();
        }
    }

    // =====================================================================================
    // МОДУЛЬ 5: MainForm.cs
    // -------------------------------------------------------------------------------------
    // Преподавательское примечание:
    // Подключение событий мыши к контроллеру. При событии MouseMove обновляется изображение
    // в области glControl.Invalidate() для моментальной реакции на перетаскивание мышью.
    // =====================================================================================
    public partial class MainForm : Form
    {
        private readonly SceneRenderer _renderer;
        private readonly RotationController _controller;
        private readonly Timer _animationTimer;

        public MainForm()
        {
            InitializeComponent();

            HexagonalPyramid pyramid = new HexagonalPyramid(radius: 1.0f, height: 2.0f);
            WireframeCube cube = new WireframeCube(size: 2.5f);

            _renderer = new SceneRenderer(pyramid, cube);
            _controller = new RotationController();

            _animationTimer = new Timer();
            _animationTimer.Interval = 20;
            _animationTimer.Tick += AnimationTimer_Tick;

            // Подписка на базовые события OpenTK GLControl
            glControl.Load += GlControl_Load;
            glControl.Resize += GlControl_Resize;
            glControl.Paint += GlControl_Paint;
            glControl.PreviewKeyDown += GlControl_PreviewKeyDown;

            // Подписка на события взаимодействия с мышью
            glControl.MouseDown += GlControl_MouseDown;
            glControl.MouseMove += GlControl_MouseMove;
            glControl.MouseUp += GlControl_MouseUp;

            KeyDown += MainForm_KeyDown;
            FormClosing += MainForm_FormClosing;
        }

        private void GlControl_Load(object sender, EventArgs e)
        {
            glControl.MakeCurrent();
            _renderer.Initialize();
            _renderer.UpdateProjection(glControl.Width, glControl.Height);
            _animationTimer.Start();
        }

        private void GlControl_Resize(object sender, EventArgs e)
        {
            if (!glControl.IsHandleCreated) return;

            glControl.MakeCurrent();
            _renderer.UpdateProjection(glControl.Width, glControl.Height);
            glControl.Invalidate();
        }

        private void GlControl_Paint(object sender, PaintEventArgs e)
        {
            if (!glControl.IsHandleCreated) return;

            glControl.MakeCurrent();
            _renderer.Render(_controller);
            glControl.SwapBuffers();
        }

        private void AnimationTimer_Tick(object sender, EventArgs e)
        {
            _controller.OnTimerTick();
            glControl.Invalidate();
        }

        // События мыши перенаправляются в контроллер
        private void GlControl_MouseDown(object sender, MouseEventArgs e)
        {
            _controller.OnMouseDown(e.Location, e.Button);
        }

        private void GlControl_MouseMove(object sender, MouseEventArgs e)
        {
            if (_controller.OnMouseMove(e.Location))
            {
                glControl.Invalidate();
            }
        }

        private void GlControl_MouseUp(object sender, MouseEventArgs e)
        {
            _controller.OnMouseUp(e.Button);
        }

        private void GlControl_PreviewKeyDown(object sender, PreviewKeyDownEventArgs e)
        {
            if (e.KeyCode == Keys.Up || e.KeyCode == Keys.Down ||
                e.KeyCode == Keys.Left || e.KeyCode == Keys.Right)
            {
                e.IsInputKey = true;
            }
        }

        private void MainForm_KeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Escape)
            {
                Application.Exit();
                return;
            }

            if (_controller.HandleKeyDown(e.KeyCode))
            {
                glControl.Invalidate();
            }
        }

        private void MainForm_FormClosing(object sender, FormClosingEventArgs e)
        {
            _animationTimer.Stop();
            _animationTimer.Dispose();
        }
    }
}
```
